/**
 * Copyright (c) 2026 MarkSecure Studio. All rights reserved.
 * Real-Time Admin Forgery Monitor & India Copyright Form XIV Packet Console
 */

import React, { useState, useMemo, useRef } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Users,
  FileKey2,
  Scale,
  Search,
  CheckCircle2,
  Clock,
  Ban,
  RotateCcw,
  FileText,
  Download,
  Printer,
  AlertTriangle,
  Fingerprint,
  Eye,
  X,
  BookOpen,
} from 'lucide-react';
import { WebGradient } from '../engine/webGradients';
import { soundEngine } from '../engine/soundEngine';
import type { UserProfileData } from '../contexts/AuthContext';
import {
  ADMIN_EMAIL,
  ForensicAlertRecord,
  ForensicAlertStatus,
  IssuedCertificateRecord,
  UserControlRecord,
  formatFirestoreTimestamp,
  setUserSuspension,
  updateCertificateStatus,
  updateForensicAlertStatus,
} from '../engine/forensicsAuditService';
import type { LegalTab } from './LegalModal';

interface AdminMonitorProps {
  activeGradient: WebGradient;
  alerts: ForensicAlertRecord[];
  certificates: IssuedCertificateRecord[];
  users: UserProfileData[];
  userControls: Record<string, UserControlRecord>;
  adminEmail: string;
  onOpenLegal: (tab?: LegalTab) => void;
  onNavigateToVerify: () => void;
}

type MonitorTab = 'alerts' | 'certificates' | 'users' | 'copyright';
type AlertFilter = 'all' | 'open' | 'investigating' | 'resolved';

export const AdminMonitor: React.FC<AdminMonitorProps> = ({
  activeGradient,
  alerts,
  certificates,
  users,
  userControls,
  adminEmail,
  onOpenLegal,
  onNavigateToVerify,
}) => {
  const [activeTab, setActiveTab] = useState<MonitorTab>('alerts');
  const [alertFilter, setAlertFilter] = useState<AlertFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<{
    uid: string;
    email: string;
    name: string;
    currentlySuspended: boolean;
    alertCount: number;
  } | null>(null);
  const [suspendReason, setSuspendReason] = useState<string>('');
  const [showExcerptPreview, setShowExcerptPreview] = useState<boolean>(false);
  const [showResearchPreview, setShowResearchPreview] = useState<boolean>(false);
  const excerptIframeRef = useRef<HTMLIFrameElement | null>(null);
  const researchIframeRef = useRef<HTMLIFrameElement | null>(null);

  const flashBanner = (type: 'ok' | 'err', text: string) => {
    setActionBanner({ type, text });
    setTimeout(() => setActionBanner(null), 4000);
  };

  // Real KPI totals computed directly from live Firestore collections
  const kpis = useMemo(() => {
    const openAlerts = alerts.filter((a) => a.status === 'open' || a.status === 'investigating').length;
    const criticalAlerts = alerts.filter(
      (a) => (a.severity === 'CRITICAL' || a.verdict === 'forged') && a.status !== 'dismissed'
    ).length;
    const activeCerts = certificates.filter((c) => c.status === 'active').length;
    const revokedCerts = certificates.filter((c) => c.status === 'revoked').length;
    const suspendedUsers = Object.values(userControls).filter((c) => c.suspended).length;
    return {
      openAlerts,
      criticalAlerts,
      totalAlerts: alerts.length,
      totalCerts: certificates.length,
      activeCerts,
      revokedCerts,
      totalUsers: users.length,
      suspendedUsers,
    };
  }, [alerts, certificates, users, userControls]);

  // Count how many alerts belong to each user UID
  const alertCountsByUid = useMemo(() => {
    const counts: Record<string, number> = {};
    alerts.forEach((a) => {
      counts[a.actorUid] = (counts[a.actorUid] || 0) + 1;
    });
    return counts;
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((a) => {
      if (alertFilter !== 'all' && a.status !== alertFilter) return false;
      if (!q) return true;
      return (
        a.actorEmail.toLowerCase().includes(q) ||
        a.actorDisplayName.toLowerCase().includes(q) ||
        a.certId.toLowerCase().includes(q) ||
        a.tamperSummary.toLowerCase().includes(q) ||
        (a.originalIssuerOrg || '').toLowerCase().includes(q)
      );
    });
  }, [alerts, alertFilter, searchQuery]);

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificates.filter((c) => {
      if (!q) return true;
      return (
        c.certId.toLowerCase().includes(q) ||
        c.recipientName.toLowerCase().includes(q) ||
        c.issuerOrg.toLowerCase().includes(q)
      );
    });
  }, [certificates, searchQuery]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        (u.organization || '').toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery]);

  const handleUpdateAlertStatus = async (
    alertId: string,
    status: ForensicAlertStatus,
    note = ''
  ) => {
    setBusyId(alertId);
    try {
      await updateForensicAlertStatus(alertId, status, note);
      soundEngine.playLockClick();
      flashBanner('ok', `Alert updated to "${status}".`);
    } catch {
      flashBanner('err', 'Failed to update alert status. Check Firestore rules or connection.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCertRevocation = async (cert: IssuedCertificateRecord) => {
    const nextStatus = cert.status === 'revoked' ? 'active' : 'revoked';
    setBusyId(cert.docId);
    try {
      await updateCertificateStatus(cert.docId, nextStatus);
      soundEngine.playLockClick();
      flashBanner(
        'ok',
        nextStatus === 'revoked'
          ? `Certificate ${cert.certId} revoked across all verifiers.`
          : `Certificate ${cert.certId} reinstated as active.`
      );
    } catch {
      flashBanner('err', 'Could not update certificate status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmSuspension = async () => {
    if (!suspendTarget) return;
    const nextSuspended = !suspendTarget.currentlySuspended;
    setBusyId(suspendTarget.uid);
    try {
      await setUserSuspension({
        targetUid: suspendTarget.uid,
        suspended: nextSuspended,
        reason:
          suspendReason.trim() ||
          (nextSuspended
            ? 'Account suspended by administrator following detected certificate tampering or forgery.'
            : 'Account reinstated by administrator.'),
        flaggedCount: suspendTarget.alertCount,
        adminEmail,
      });
      soundEngine.playPassSound();
      flashBanner(
        'ok',
        nextSuspended
          ? `Suspended ${suspendTarget.email}. Access is revoked immediately.`
          : `Reinstated ${suspendTarget.email}.`
      );
      setSuspendTarget(null);
      setSuspendReason('');
    } catch {
      flashBanner('err', 'Could not update user control record.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePrintExcerpt = () => {
    const win = excerptIframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
    }
  };

  const handlePrintResearch = () => {
    const win = researchIframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center border border-white/20 shrink-0"
              style={{ backgroundImage: activeGradient.css }}
            >
              <ShieldAlert className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight font-display">
              Real-Time Forgery Monitor
            </h1>
          </div>
          <p className="text-xs text-neutral-400">
            Live Firebase audit stream restricted to verified administrator{' '}
            <span className="text-neutral-200 font-mono">{adminEmail}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter email, cert ID, org..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/35"
            />
          </div>
          <button
            type="button"
            onClick={onNavigateToVerify}
            className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/14 border border-white/15 text-xs font-medium text-neutral-200 hover:text-white transition-colors cursor-pointer"
          >
            Test Tamper in Verifier
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {actionBanner && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
            actionBanner.type === 'ok'
              ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/70 border-rose-500/40 text-rose-200'
          }`}
        >
          <span>{actionBanner.text}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Metric Strip (100% live Firestore counts, tabular numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-black/45 border border-white/10 p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Open Forgery Alerts</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">{kpis.openAlerts}</span>
            <span className="text-[11px] text-neutral-400 tabular-nums">
              of {kpis.totalAlerts} total
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-black/45 border border-white/10 p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Critical / Forged Events</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">{kpis.criticalAlerts}</span>
            <span className="text-[11px] text-neutral-400">requires triage</span>
          </div>
        </div>

        <div className="rounded-xl bg-black/45 border border-white/10 p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Issued Certificates</span>
            <FileKey2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">{kpis.totalCerts}</span>
            <span className="text-[11px] text-neutral-400 tabular-nums">
              {kpis.activeCerts} active · {kpis.revokedCerts} revoked
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-black/45 border border-white/10 p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Registered Accounts</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white tabular-nums">{kpis.totalUsers}</span>
            <span className="text-[11px] text-neutral-400 tabular-nums">
              {kpis.suspendedUsers} suspended
            </span>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-2">
        <div className="flex items-center gap-1">
          {[
            { id: 'alerts' as const, label: 'Live Forgery Alerts', count: kpis.openAlerts, icon: ShieldAlert },
            { id: 'certificates' as const, label: 'Certificate Registry', count: kpis.totalCerts, icon: FileKey2 },
            { id: 'users' as const, label: 'Users & Access Control', count: kpis.totalUsers, icon: Users },
            { id: 'copyright' as const, label: 'Copyright, Form XIV & IEEE Paper', count: null, icon: Scale },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.playLockClick();
                  setActiveTab(tab.id);
                }}
                style={active ? { backgroundImage: activeGradient.css } : undefined}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'text-white font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-black/40 text-[10px] font-mono tabular-nums">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'alerts' && (
          <div className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-lg p-0.5">
            {(['all', 'open', 'investigating', 'resolved'] as AlertFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setAlertFilter(f)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                  alertFilter === f
                    ? 'bg-white/15 text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: LIVE FORGERY ALERTS */}
      {activeTab === 'alerts' && (
        <div className="space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="rounded-xl bg-black/40 border border-white/10 p-10 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-sm font-semibold text-white">No tampering or forgery alerts in this view</p>
              <p className="text-xs text-neutral-400 max-w-md mx-auto">
                Whenever any signed-in user uploads a forged/tampered certificate in Verify Forensics, runs an attack simulation, or fails a Batch Scholarship Audit, their identity and forensic evidence appear here in real time.
              </p>
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const targetControl = userControls[alert.actorUid];
              const isTargetSuspended = Boolean(targetControl?.suspended);
              const isTargetAdmin = alert.actorEmail.toLowerCase() === ADMIN_EMAIL;

              return (
                <div
                  key={alert.alertId}
                  className={`rounded-xl bg-black/50 border p-4 space-y-3 transition-colors ${
                    alert.status === 'open' && alert.severity === 'CRITICAL'
                      ? 'border-rose-500/45'
                      : alert.status === 'open'
                      ? 'border-amber-500/35'
                      : 'border-white/10'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    {/* Culprit / Actor Block */}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                            alert.verdict === 'forged'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              : alert.verdict === 'tampered'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-neutral-700/60 text-neutral-200 border border-white/15'
                          }`}
                        >
                          {alert.verdict === 'not_found' ? 'UNVERIFIED / STRIPPED' : alert.verdict}
                        </span>
                        <span className="text-[11px] font-mono text-neutral-400">
                          {alert.severity} · {alert.sourceModule.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatFirestoreTimestamp(alert.createdAt)}
                        </span>
                      </div>

                      <div className="text-sm text-white font-semibold flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-rose-300">Suspect / Session Actor:</span>
                        <span>{alert.actorDisplayName}</span>
                        <span className="text-xs font-mono text-neutral-300">({alert.actorEmail})</span>
                        {isTargetSuspended && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-600/30 text-rose-200 border border-rose-500/50">
                            SUSPENDED
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-neutral-300 leading-relaxed">{alert.tamperSummary}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-400 font-mono pt-0.5">
                        <span>Cert ID: {alert.certId}</span>
                        <span>Match: {alert.matchScore}%</span>
                        <span>Provider: {alert.actorProvider}</span>
                        {alert.originalIssuerOrg && (
                          <span>Issuer Org: {alert.originalIssuerOrg}</span>
                        )}
                        {alert.tamperedSectors.length > 0 && (
                          <span>Sectors: [{alert.tamperedSectors.join(', ')}]</span>
                        )}
                        {alert.honeytokenCanaryId && (
                          <span className="text-amber-300">Canary: {alert.honeytokenCanaryId}</span>
                        )}
                      </div>
                    </div>

                    {/* Right Action Controls */}
                    <div className="flex flex-wrap md:flex-col items-stretch gap-1.5 shrink-0">
                      <div className="flex items-center gap-1.5">
                        {alert.status !== 'investigating' && alert.status !== 'resolved' && (
                          <button
                            type="button"
                            disabled={busyId === alert.alertId}
                            onClick={() => handleUpdateAlertStatus(alert.alertId, 'investigating')}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-[11px] font-medium text-amber-200 cursor-pointer disabled:opacity-50"
                          >
                            Investigate
                          </button>
                        )}
                        {alert.status !== 'resolved' && (
                          <button
                            type="button"
                            disabled={busyId === alert.alertId}
                            onClick={() => handleUpdateAlertStatus(alert.alertId, 'resolved')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-[11px] font-medium text-emerald-200 cursor-pointer disabled:opacity-50"
                          >
                            Resolve
                          </button>
                        )}
                        {alert.status !== 'dismissed' && (
                          <button
                            type="button"
                            disabled={busyId === alert.alertId}
                            onClick={() => handleUpdateAlertStatus(alert.alertId, 'dismissed')}
                            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-medium text-neutral-300 cursor-pointer disabled:opacity-50"
                          >
                            Dismiss
                          </button>
                        )}
                      </div>

                      {!isTargetAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setSuspendTarget({
                              uid: alert.actorUid,
                              email: alert.actorEmail,
                              name: alert.actorDisplayName,
                              currentlySuspended: isTargetSuspended,
                              alertCount: alertCountsByUid[alert.actorUid] || 1,
                            });
                            setSuspendReason(
                              isTargetSuspended
                                ? ''
                                : `Suspended following ${alert.verdict.toUpperCase()} alert on ${alert.certId}`
                            );
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                            isTargetSuspended
                              ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/35 text-emerald-200'
                              : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-200'
                          }`}
                        >
                          {isTargetSuspended ? (
                            <>
                              <RotateCcw className="w-3 h-3" />
                              <span>Reinstate Actor</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3 h-3" />
                              <span>Suspend Suspect</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: ISSUED CERTIFICATE REGISTRY */}
      {activeTab === 'certificates' && (
        <div className="rounded-xl bg-black/45 border border-white/10 overflow-x-auto">
          {filteredCertificates.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <FileKey2 className="w-8 h-8 text-neutral-500 mx-auto" />
              <p className="text-sm font-semibold text-white">No certificates registered yet</p>
              <p className="text-xs text-neutral-400">
                Export any watermarked certificate from Image Studio to register its cryptographic receipt here automatically.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-neutral-400 bg-white/[0.02]">
                  <th className="py-3 px-4 font-semibold">Certificate ID</th>
                  <th className="py-3 px-4 font-semibold">Recipient / Asset</th>
                  <th className="py-3 px-4 font-semibold">Issuing Organization</th>
                  <th className="py-3 px-4 font-semibold">Tier &amp; Format</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Issued</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredCertificates.map((cert) => (
                  <tr key={cert.docId} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-mono text-white font-medium">{cert.certId}</td>
                    <td className="py-3 px-4 text-neutral-200">{cert.recipientName}</td>
                    <td className="py-3 px-4 text-neutral-300">{cert.issuerOrg}</td>
                    <td className="py-3 px-4 text-neutral-400 font-mono">
                      {cert.securityLevel} · {cert.format.toUpperCase()}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                          cert.status === 'revoked'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {cert.status === 'revoked' ? 'REVOKED' : 'ACTIVE'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-neutral-400 whitespace-nowrap">
                      {formatFirestoreTimestamp(cert.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={busyId === cert.docId}
                        onClick={() => handleToggleCertRevocation(cert)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer disabled:opacity-50 ${
                          cert.status === 'revoked'
                            ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/35 text-emerald-200'
                            : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        {cert.status === 'revoked' ? 'Reinstate' : 'Revoke'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 3: REGISTERED USERS & ACCESS CONTROL */}
      {activeTab === 'users' && (
        <div className="rounded-xl bg-black/45 border border-white/10 overflow-x-auto">
          {filteredUsers.length === 0 ? (
            <div className="p-10 text-center text-xs text-neutral-400">
              No registered user profiles match your filter.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-neutral-400 bg-white/[0.02]">
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Provider</th>
                  <th className="py-3 px-4 font-semibold">Organization</th>
                  <th className="py-3 px-4 font-semibold">Alerts Triggered</th>
                  <th className="py-3 px-4 font-semibold">Account Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Access Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((u) => {
                  const control = userControls[u.uid];
                  const suspended = Boolean(control?.suspended);
                  const count = alertCountsByUid[u.uid] || 0;
                  const isSelfAdmin = u.email.toLowerCase() === ADMIN_EMAIL;

                  return (
                    <tr key={u.uid} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {u.photoURL ? (
                            <img
                              src={u.photoURL}
                              alt={u.displayName}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded-full object-cover border border-white/20"
                            />
                          ) : (
                            <div
                              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                              style={{ backgroundImage: activeGradient.css }}
                            >
                              {(u.displayName || 'U').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="text-white font-semibold flex items-center gap-1.5">
                              <span>{u.displayName}</span>
                              {isSelfAdmin && (
                                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/10 text-amber-300">
                                  Admin
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-neutral-400 font-mono">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-neutral-300">
                        {u.provider === 'github.com' ? 'GitHub' : 'Google (Gmail)'}
                      </td>
                      <td className="py-3 px-4 text-neutral-300">{u.organization || '—'}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <span className={count > 0 ? 'text-rose-300 font-semibold' : 'text-neutral-400'}>
                          {count}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                            suspended
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {suspended ? 'SUSPENDED' : 'ACTIVE'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isSelfAdmin ? (
                          <span className="text-[11px] text-neutral-500 font-mono">Protected Owner</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSuspendTarget({
                                uid: u.uid,
                                email: u.email,
                                name: u.displayName,
                                currentlySuspended: suspended,
                                alertCount: count,
                              });
                              setSuspendReason(control?.reason || '');
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                              suspended
                                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/35 text-emerald-200'
                                : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-200'
                            }`}
                          >
                            {suspended ? 'Reinstate' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB 4: INDIA COPYRIGHT OFFICE (FORM XIV) SUBMISSION PACKET */}
      {activeTab === 'copyright' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-black/50 border border-white/10 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white font-display">
                  India Copyright Office — Form XIV Submission Packet (Computer Software)
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Prepared under Rule 70(5) of the Copyright Rules, 2013 (amended 2021): clean unredacted First 10 + Last 10 pages of MarkSecure Studio source code with zero secrets or third-party dependencies.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenLegal('license')}
                className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-medium text-white cursor-pointer shrink-0"
              >
                View License &amp; Legal Docs
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* File 1: 20-Page Source Code Excerpt */}
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-amber-300">
                    <Fingerprint className="w-4 h-4" />
                    <span className="text-xs font-semibold">Mandatory Upload #1</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    20-Page Source Code Excerpt (Rule 70(5))
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Exact A4 print-ready First 10 Pages + Last 10 Pages of original MarkSecure Studio TypeScript/React code. Print directly to PDF for copyright.gov.in.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowExcerptPreview(true)}
                    style={{ backgroundImage: activeGradient.css }}
                    className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview &amp; Print PDF</span>
                  </button>
                  <a
                    href="/copyright/01_MarkSecure_Studio_Source_Code_Excerpt_Rule70_5.html"
                    download="MarkSecure_Studio_Source_Code_Excerpt_20_Pages.html"
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                    title="Download printable HTML file"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* File 2: Form XIV Pre-Filled Reference */}
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <FileText className="w-4 h-4" />
                    <span className="text-xs font-semibold">Filing Guide #2</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Form XIV &amp; Statement of Particulars
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Exact field-by-field answers for Columns 1–17 of Statement of Particulars, Statement of Further Particulars, and ₹500 portal fee steps.
                  </p>
                </div>
                <a
                  href="/copyright/02_Form_XIV_Filing_Sheet_And_Particulars.md"
                  download="MarkSecure_Studio_Form_XIV_Particulars_Guide.md"
                  className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Form XIV Guide (.md)</span>
                </a>
              </div>

              {/* File 3: Software Technical Summary */}
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sky-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-xs font-semibold">Supporting Upload #3</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Software Architecture &amp; Manual Summary
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Concise technical specification of MarkSecure Studio&apos;s cryptographic steganography, C2PA provenance, and forensic verification algorithms.
                  </p>
                </div>
                <a
                  href="/copyright/03_Software_Description_Summary.md"
                  download="MarkSecure_Studio_Software_Description.md"
                  className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Technical Summary (.md)</span>
                </a>
              </div>
            </div>
          </div>

          {/* IEEE Standard Research Paper Section */}
          <div className="rounded-xl bg-black/50 border border-white/10 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white font-display flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-300" />
                  <span>IEEE Standard Research Paper — MarkSecure Studio</span>
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Complete two-column IEEE manuscript detailing 5-sector MKSEC2 LSB steganography, blue-LSB-masked perceptual hashing, Sobel/entropy anti-inpainting, L-infinity anti-AI lattice, honeytokens, C2PA v1.3, Web Worker batch scale, and Eight-Pillar Firestore monitoring.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Direct IEEE PDF Download */}
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-rose-300">
                    <FileText className="w-4 h-4" />
                    <span className="text-xs font-semibold">Compiled PDF (Ready Now)</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    IEEE Research Paper (.pdf)
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    7-page two-column A4 IEEE PDF complete with Title, Abstract, Sections I–IX, vector Fig. 1 &amp; Fig. 2, Equations (1)–(13), Algorithm 1, Tables I–V, and References [1]–[12].
                  </p>
                </div>
                <div className="space-y-1.5">
                  <a
                    href="/research/MarkSecure_Studio_IEEE_Research_Paper.pdf"
                    download="MarkSecure_Studio_IEEE_Research_Paper.pdf"
                    style={{ backgroundImage: activeGradient.css }}
                    className="py-2 px-3 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download IEEE PDF (.pdf)</span>
                  </a>
                  <div className="grid grid-cols-2 gap-1.5">
                    <a
                      href="/research/MarkSecure_Studio_Conference_Abstract.pdf"
                      download="MarkSecure_Studio_Conference_Abstract.pdf"
                      className="py-2 px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-xs font-semibold text-emerald-200 hover:text-white flex items-center justify-center gap-1 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Abstract (PDF)</span>
                    </a>
                    <a
                      href="/research/MarkSecure_Studio_Abstract.docx"
                      download="MarkSecure_Studio_Abstract.docx"
                      className="py-2 px-2.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-xs font-semibold text-cyan-200 hover:text-white flex items-center justify-center gap-1 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Abstract (.docx)</span>
                    </a>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <a
                      href="/research/MarkSecure_Studio_ICCT2026_Presentation.pptx"
                      download="MarkSecure_Studio_ICCT2026_Presentation.pptx"
                      className="py-2 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-xs font-semibold text-amber-200 hover:text-white flex items-center justify-center gap-1 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>ICCT PPT (.pptx)</span>
                    </a>
                    <a
                      href="/research/MarkSecure_Studio_Workflow_and_Issuer_Guide.pdf"
                      download="MarkSecure_Studio_Workflow_and_Issuer_Guide.pdf"
                      className="py-2 px-2.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/35 text-xs font-semibold text-indigo-200 hover:text-white flex items-center justify-center gap-1 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Issuer Guide (PDF)</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Camera-Ready Two-Column Interactive Preview & Print */}
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-amber-300">
                    <Eye className="w-4 h-4" />
                    <span className="text-xs font-semibold">Camera-Ready HTML View</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Read &amp; Print Two-Column Paper
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Open the camera-ready IEEE paper right inside the app with crisp SVG diagrams and 1-click browser print / Save as PDF support.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowResearchPreview(true)}
                  className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview &amp; Print Paper</span>
                </button>
              </div>

              {/* Official IEEEtran LaTeX Source */}
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-xs font-semibold">IEEE Xplore / Overleaf Source</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    IEEEtran LaTeX Manuscript (.tex)
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Official <code className="text-neutral-200">\documentclass[conference]&#123;IEEEtran&#125;</code> source ready to upload directly to Overleaf or IEEE conference submission portals.
                  </p>
                </div>
                <a
                  href="/research/MarkSecure_Studio_IEEE_Research_Paper.tex"
                  download="MarkSecure_Studio_IEEE_Research_Paper.tex"
                  className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download LaTeX (.tex)</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspend / Reinstate Confirmation Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#140812] border border-white/15 shadow-2xl overflow-hidden">
            <div className="h-[3px] w-full" style={{ backgroundImage: activeGradient.css }} />
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {suspendTarget.currentlySuspended ? 'Reinstate User Account' : 'Suspend Suspect Account'}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5 font-mono">
                    {suspendTarget.name} ({suspendTarget.email})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSuspendTarget(null)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-300">
                  Administrative Audit Reason
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Document the forensic incident or reason for this action..."
                  className="w-full rounded-lg bg-black/60 border border-white/15 p-2.5 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/35"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSuspendTarget(null)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === suspendTarget.uid}
                  onClick={handleConfirmSuspension}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 ${
                    suspendTarget.currentlySuspended
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-rose-600 hover:bg-rose-500'
                  }`}
                >
                  {suspendTarget.currentlySuspended ? 'Confirm Reinstatement' : 'Confirm Suspension'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable 20-Page Rule 70(5) Excerpt Modal */}
      {showExcerptPreview && (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-5xl h-[90vh] rounded-2xl bg-[#140812] border border-white/15 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#1a0a18]">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Rule 70(5) Source Code Excerpt — First 10 &amp; Last 10 Pages (20 Pages Total)
                </h3>
                <p className="text-[11px] text-neutral-400">
                  Click &ldquo;Print / Save as PDF&rdquo; and choose &ldquo;Save as PDF&rdquo; with A4 paper size for copyright.gov.in upload.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintExcerpt}
                  style={{ backgroundImage: activeGradient.css }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save as PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowExcerptPreview(false)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              ref={excerptIframeRef}
              src="/copyright/01_MarkSecure_Studio_Source_Code_Excerpt_Rule70_5.html"
              title="MarkSecure Studio Rule 70(5) Source Code Excerpt"
              className="flex-1 w-full bg-white"
            />
          </div>
        </div>
      )}
      {/* Camera-Ready IEEE Research Paper Preview Modal */}
      {showResearchPreview && (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-5xl h-[90vh] rounded-2xl bg-[#140812] border border-white/15 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#1a0a18]">
              <div>
                <h3 className="text-sm font-bold text-white">
                  MarkSecure Studio — IEEE Research Paper (Camera-Ready Two-Column Edition)
                </h3>
                <p className="text-[11px] text-neutral-400">
                  Download the compiled PDF directly or click Print / Save as PDF.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/research/MarkSecure_Studio_IEEE_Research_Paper.pdf"
                  download="MarkSecure_Studio_IEEE_Research_Paper.pdf"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </a>
                <button
                  type="button"
                  onClick={handlePrintResearch}
                  style={{ backgroundImage: activeGradient.css }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save as PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowResearchPreview(false)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              ref={researchIframeRef}
              src="/research/MarkSecure_Studio_IEEE_Research_Paper.html"
              title="MarkSecure Studio IEEE Research Paper"
              className="flex-1 w-full bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
