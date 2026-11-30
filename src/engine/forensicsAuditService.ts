/**
 * Copyright (c) 2026 MarkSecure Studio. All rights reserved.
 * Real-Time Certificate Registry & Admin Forgery Telemetry Service
 */

import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../firebase';
import type { AuthProviderId, UserProfileData } from '../contexts/AuthContext';

export const ADMIN_EMAIL = 'nsmxa45vikram@gmail.com';

export function isAdminUser(user: User | null | undefined): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === ADMIN_EMAIL;
}

export type CertificateSecurityLevel =
  | 'standard'
  | 'tamper-evident'
  | 'high-forensic'
  | 'military-immune';

export type CertificateExportFormat = 'png' | 'webp' | 'avif' | 'jpeg' | 'batch_zip';
export type CertificateLifecycleStatus = 'active' | 'revoked';
export type ForensicAlertVerdict = 'tampered' | 'forged' | 'not_found';
export type ForensicAlertSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM';
export type ForensicSourceModule = 'verify' | 'batch_audit' | 'attack_sim';
export type ForensicAlertStatus = 'open' | 'investigating' | 'resolved' | 'dismissed';

export interface IssuedCertificateRecord {
  docId: string;
  certId: string;
  issuerUid: string;
  issuerOrg: string;
  recipientName: string;
  sha256Digest?: string;
  honeytokenCanaryId?: string;
  securityLevel: CertificateSecurityLevel;
  format: CertificateExportFormat;
  status: CertificateLifecycleStatus;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface ForensicAlertRecord {
  alertId: string;
  actorUid: string;
  actorEmail: string;
  actorDisplayName: string;
  actorProvider: AuthProviderId;
  certId: string;
  verdict: ForensicAlertVerdict;
  severity: ForensicAlertSeverity;
  sourceModule: ForensicSourceModule;
  matchScore: number;
  tamperedSectors: number[];
  tamperSummary: string;
  honeytokenCanaryId?: string;
  originalIssuerOrg?: string;
  originalIssuerUid?: string;
  status: ForensicAlertStatus;
  adminNote?: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface UserControlRecord {
  uid: string;
  suspended: boolean;
  reason: string;
  flaggedCount: number;
  updatedBy: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
  if (cleaned.length >= 1) return cleaned;
  return `${fallbackPrefix}_${Date.now()}`;
}

function clampString(val: string | null | undefined, maxLen: number, fallback = ''): string {
  const s = (val || '').trim();
  if (!s) return fallback;
  return s.slice(0, maxLen);
}

function resolveUserProvider(user: User): AuthProviderId {
  const matched = user.providerData.find(
    (p) => p.providerId === 'github.com' || p.providerId === 'google.com'
  );
  return matched?.providerId === 'github.com' ? 'github.com' : 'google.com';
}

function normalizeSecurityLevel(level?: string): CertificateSecurityLevel {
  if (
    level === 'standard' ||
    level === 'tamper-evident' ||
    level === 'high-forensic' ||
    level === 'military-immune'
  ) {
    return level;
  }
  return 'high-forensic';
}

/**
 * Records a cryptographic issuance receipt in /issued_certificates/{certDocId}
 * whenever an authenticated issuer exports a protected image/certificate.
 */
export async function registerIssuedCertificate(params: {
  user: User | null;
  certId: string;
  recipientName: string;
  issuerOrg: string;
  securityLevel?: string;
  format: CertificateExportFormat;
  sha256Digest?: string;
  honeytokenCanaryId?: string;
}): Promise<string | null> {
  const { user } = params;
  if (!user || !user.emailVerified || !user.email) return null;

  const cleanCertId = clampString(params.certId, 80, `MKSEC-${Date.now()}`);
  const certDocId = sanitizeFirestoreId(cleanCertId, 'cert');
  const docPath = `issued_certificates/${certDocId}`;
  const docRef = doc(db, 'issued_certificates', certDocId);

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      return certDocId;
    }

    await setDoc(docRef, {
      certId: cleanCertId,
      issuerUid: user.uid,
      issuerOrg: clampString(params.issuerOrg, 120, 'MarkSecure Authenticity Authority'),
      recipientName: clampString(params.recipientName, 120, 'Protected Asset'),
      sha256Digest: clampString(params.sha256Digest, 128, ''),
      honeytokenCanaryId: clampString(params.honeytokenCanaryId, 64, ''),
      securityLevel: normalizeSecurityLevel(params.securityLevel),
      format: params.format,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return certDocId;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, docPath);
    } catch {
      // Structured diagnostic logged; do not block local file download
    }
    return null;
  }
}

/**
 * Cross-checks a decoded certificate ID against the official Firestore registry
 * to detect revoked certificates or identify the original issuing organization.
 */
export async function lookupIssuedCertificate(
  certId: string
): Promise<IssuedCertificateRecord | null> {
  if (!certId || certId === 'UNVERIFIED') return null;
  const certDocId = sanitizeFirestoreId(certId, 'cert');
  const docPath = `issued_certificates/${certDocId}`;
  try {
    const snap = await getDoc(doc(db, 'issued_certificates', certDocId));
    if (!snap.exists()) return null;
    return {
      docId: snap.id,
      ...(snap.data() as Omit<IssuedCertificateRecord, 'docId'>),
    };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.GET, docPath);
    } catch {
      // Non-fatal lookup failure
    }
    return null;
  }
}

/**
 * Reports a real-time tamper, forgery, or honeytoken tripwire alert to /forensic_alerts/{alertId}.
 * Automatically attributes the active authenticated user session so the Admin Monitor
 * receives an immediate notification identifying who submitted/triggered the forged file.
 */
export async function reportForensicAlert(params: {
  user: User | null;
  certId?: string;
  verdict: ForensicAlertVerdict;
  sourceModule: ForensicSourceModule;
  matchScore?: number;
  tamperedSectors?: number[];
  tamperSummary: string;
  honeytokenCanaryId?: string;
  originalIssuerOrg?: string;
  originalIssuerUid?: string;
  threatLevel?: string;
}): Promise<string | null> {
  const { user } = params;
  if (!user || !user.emailVerified || !user.email) return null;

  const rand = Math.random().toString(36).slice(2, 8);
  const alertId = sanitizeFirestoreId(`alert_${Date.now()}_${rand}`, 'alert');
  const docPath = `forensic_alerts/${alertId}`;

  const cleanCertId = clampString(params.certId, 80, 'UNVERIFIED');

  let issuerOrg = clampString(params.originalIssuerOrg, 120, '');
  let issuerUid = clampString(params.originalIssuerUid, 128, '');

  if (cleanCertId !== 'UNVERIFIED' && (!issuerOrg || !issuerUid)) {
    const registryMatch = await lookupIssuedCertificate(cleanCertId);
    if (registryMatch) {
      issuerOrg = issuerOrg || registryMatch.issuerOrg;
      issuerUid = issuerUid || registryMatch.issuerUid;
    }
  }

  let severity: ForensicAlertSeverity = 'HIGH';
  if (
    params.verdict === 'forged' ||
    params.threatLevel === 'CRITICAL' ||
    Boolean(params.honeytokenCanaryId)
  ) {
    severity = 'CRITICAL';
  } else if (params.verdict === 'not_found') {
    severity = 'MEDIUM';
  }

  const rawScore = typeof params.matchScore === 'number' && !Number.isNaN(params.matchScore)
    ? params.matchScore
    : 0;
  const boundedScore = Math.max(0, Math.min(100, Math.round(rawScore * 10) / 10));

  const boundedSectors = Array.isArray(params.tamperedSectors)
    ? params.tamperedSectors
        .filter((s) => typeof s === 'number' && Number.isFinite(s))
        .slice(0, 5)
    : [];

  const displayName = clampString(
    user.displayName || user.email.split('@')[0],
    100,
    'MarkSecure User'
  );

  try {
    await setDoc(doc(db, 'forensic_alerts', alertId), {
      alertId,
      actorUid: user.uid,
      actorEmail: user.email.slice(0, 254),
      actorDisplayName: displayName,
      actorProvider: resolveUserProvider(user),
      certId: cleanCertId,
      verdict: params.verdict,
      severity,
      sourceModule: params.sourceModule,
      matchScore: boundedScore,
      tamperedSectors: boundedSectors,
      tamperSummary: clampString(
        params.tamperSummary,
        500,
        `Forensic integrity failure detected (${params.verdict}).`
      ),
      honeytokenCanaryId: clampString(params.honeytokenCanaryId, 64, ''),
      originalIssuerOrg: issuerOrg,
      originalIssuerUid: issuerUid,
      status: 'open',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return alertId;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    } catch {
      // Structured error logged; keep verification UX smooth
    }
    return null;
  }
}

/**
 * Admin Real-Time Listener: /forensic_alerts (ordered newest first)
 */
export function subscribeToForensicAlerts(
  onData: (alerts: ForensicAlertRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'forensic_alerts'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: ForensicAlertRecord[] = snapshot.docs.map((d) => ({
        alertId: d.id,
        ...(d.data() as Omit<ForensicAlertRecord, 'alertId'>),
      }));
      onData(rows);
    },
    (err) => {
      onError?.(err);
      try {
        handleFirestoreError(err, OperationType.LIST, 'forensic_alerts');
      } catch {
        // Handled by caller
      }
    }
  );
}

/**
 * Admin Real-Time Listener: /issued_certificates
 */
export function subscribeToIssuedCertificates(
  onData: (certs: IssuedCertificateRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'issued_certificates'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: IssuedCertificateRecord[] = snapshot.docs.map((d) => ({
        docId: d.id,
        ...(d.data() as Omit<IssuedCertificateRecord, 'docId'>),
      }));
      onData(rows);
    },
    (err) => {
      onError?.(err);
      try {
        handleFirestoreError(err, OperationType.LIST, 'issued_certificates');
      } catch {
        // Handled by caller
      }
    }
  );
}

/**
 * Admin Real-Time Listener: /users
 */
export function subscribeToRegisteredUsers(
  onData: (users: UserProfileData[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'users'), orderBy('updatedAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: UserProfileData[] = snapshot.docs.map((d) => ({
        ...(d.data() as UserProfileData),
        uid: d.id,
      }));
      onData(rows);
    },
    (err) => {
      onError?.(err);
      try {
        handleFirestoreError(err, OperationType.LIST, 'users');
      } catch {
        // Handled by caller
      }
    }
  );
}

/**
 * Admin Real-Time Listener: /user_controls
 */
export function subscribeToUserControls(
  onData: (controls: Record<string, UserControlRecord>) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'user_controls'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, UserControlRecord> = {};
      snapshot.docs.forEach((d) => {
        map[d.id] = {
          ...(d.data() as UserControlRecord),
          uid: d.id,
        };
      });
      onData(map);
    },
    (err) => {
      onError?.(err);
      try {
        handleFirestoreError(err, OperationType.LIST, 'user_controls');
      } catch {
        // Handled by caller
      }
    }
  );
}

/**
 * Signed-in User Real-Time Listener: /user_controls/{uid}
 * Immediately detects if Admin suspends the active user's account.
 */
export function subscribeToOwnUserControl(
  uid: string,
  onData: (control: UserControlRecord | null) => void
): Unsubscribe {
  const docRef = doc(db, 'user_controls', uid);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({
        ...(snap.data() as UserControlRecord),
        uid: snap.id,
      });
    },
    () => {
      // Non-fatal if doc does not exist or offline
      onData(null);
    }
  );
}

/**
 * Admin Action: Update Forensic Alert status & note
 */
export async function updateForensicAlertStatus(
  alertId: string,
  status: ForensicAlertStatus,
  adminNote = ''
): Promise<void> {
  const docPath = `forensic_alerts/${alertId}`;
  try {
    await updateDoc(doc(db, 'forensic_alerts', alertId), {
      status,
      adminNote: clampString(adminNote, 300, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }
}

/**
 * Admin/Issuer Action: Revoke or reinstate an issued certificate
 */
export async function updateCertificateStatus(
  certDocId: string,
  status: CertificateLifecycleStatus
): Promise<void> {
  const docPath = `issued_certificates/${certDocId}`;
  try {
    await updateDoc(doc(db, 'issued_certificates', certDocId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }
}

/**
 * Admin Action: Suspend or Reinstate a user account in /user_controls/{uid}
 */
export async function setUserSuspension(params: {
  targetUid: string;
  suspended: boolean;
  reason: string;
  flaggedCount: number;
  adminEmail: string;
}): Promise<void> {
  const { targetUid, suspended, reason, flaggedCount, adminEmail } = params;
  const docPath = `user_controls/${targetUid}`;
  const docRef = doc(db, 'user_controls', targetUid);

  try {
    const existingSnap = await getDoc(docRef);
    const boundedCount = Math.max(0, Math.min(10000, Math.round(flaggedCount || 0)));
    const safeReason = clampString(reason, 300, '');
    const safeAdminEmail = clampString(adminEmail, 254, ADMIN_EMAIL);

    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        suspended,
        reason: safeReason,
        flaggedCount: boundedCount,
        updatedBy: safeAdminEmail,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        uid: targetUid,
        suspended,
        reason: safeReason,
        flaggedCount: boundedCount,
        updatedBy: safeAdminEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export function formatFirestoreTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    const secs = Number((ts as { seconds: number }).seconds);
    if (!Number.isNaN(secs)) {
      return new Date(secs * 1000).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    }
  }
  return 'Just now';
}
