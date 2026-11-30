import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  githubProvider,
  firebaseProjectConfig,
  OperationType,
  handleFirestoreError,
} from '../firebase';
import {
  isAdminUser,
  subscribeToOwnUserControl,
} from '../engine/forensicsAuditService';

export type AuthProviderId = 'google.com' | 'github.com';

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  provider: AuthProviderId;
  organization?: string;
  preferredGradientId?: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface AuthErrorDetail {
  code: string;
  message: string;
  needsGithubSetup?: boolean;
  needsDomainSetup?: boolean;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfileData | null;
  isAdmin: boolean;
  isSuspended: boolean;
  suspensionReason: string;
  authReady: boolean;
  authBusy: AuthProviderId | null;
  authError: AuthErrorDetail | null;
  clearAuthError: () => void;
  signInWithGoogle: (options?: { organization?: string; preferredGradientId?: string }) => Promise<void>;
  signInWithGithub: (options?: { organization?: string; preferredGradientId?: string }) => Promise<void>;
  signOutUser: () => Promise<void>;
  updateUserPreferences: (updates: { organization?: string; preferredGradientId?: string }) => Promise<void>;
  firebaseAuthCallbackUrl: string;
  firebaseProjectId: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Enforce firebase-blueprint.json length & URL boundaries defensively before Firestore writes
const sanitizeString = (val: string | null | undefined, maxLen: number, fallback = ''): string => {
  const trimmed = (val || '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
};

const sanitizeHttpsUrl = (url: string | null | undefined): string => {
  const trimmed = (url || '').trim();
  if (trimmed.startsWith('https://')) {
    return trimmed.slice(0, 500);
  }
  return '';
};

const resolveProviderId = (user: User, preferred?: AuthProviderId): AuthProviderId => {
  if (preferred) return preferred;
  const matched = user.providerData.find(
    (p) => p.providerId === 'github.com' || p.providerId === 'google.com'
  );
  return matched?.providerId === 'github.com' ? 'github.com' : 'google.com';
};

const mapAuthError = (err: unknown, provider: AuthProviderId): AuthErrorDetail => {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : 'auth/unknown';
  const providerLabel = provider === 'github.com' ? 'GitHub' : 'Google (Gmail)';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: `${providerLabel} sign-in window was closed before completing authentication.`,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'Another sign-in popup was already open. Please try again.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: 'Your browser blocked the sign-in popup. Allow popups for this site and try again.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message:
          'An account with this email already exists using a different provider. Sign in with the provider you originally registered with.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          provider === 'github.com'
            ? 'GitHub Sign-In is not enabled yet in your Firebase project. Enable GitHub under Firebase Console → Authentication → Sign-in method.'
            : 'Google Sign-In is not enabled in your Firebase project.',
        needsGithubSetup: provider === 'github.com',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `This domain (${typeof window !== 'undefined' ? window.location.hostname : 'current host'}) is not in Firebase Authorized Domains yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`,
        needsDomainSetup: true,
      };
    default:
      return {
        code,
        message:
          err instanceof Error
            ? err.message
            : `Unable to authenticate with ${providerLabel}. Please try again.`,
      };
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [isSuspended, setIsSuspended] = useState<boolean>(false);
  const [suspensionReason, setSuspensionReason] = useState<string>('');
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<AuthProviderId | null>(null);
  const [authError, setAuthError] = useState<AuthErrorDetail | null>(null);

  const isAdmin = isAdminUser(user);
  const firebaseProjectId = firebaseProjectConfig.projectId;
  const firebaseAuthCallbackUrl = `https://${firebaseProjectConfig.authDomain}/__/auth/handler`;

  const syncUserProfile = useCallback(
    async (
      firebaseUser: User,
      options?: {
        provider?: AuthProviderId;
        organization?: string;
        preferredGradientId?: string;
      }
    ) => {
      const provider = resolveProviderId(firebaseUser, options?.provider);
      const safeDisplayName = sanitizeString(
        firebaseUser.displayName || firebaseUser.email?.split('@')[0],
        100,
        'MarkSecure Creator'
      );
      const safeEmail = sanitizeString(firebaseUser.email, 254);
      const safePhoto = sanitizeHttpsUrl(firebaseUser.photoURL);
      const safeOrg = sanitizeString(options?.organization, 120);
      const safeGradient = sanitizeString(options?.preferredGradientId, 64);

      // Build immediate in-memory profile so UI updates without delay (even before Firestore resolves)
      const fallbackProfile: UserProfileData = {
        uid: firebaseUser.uid,
        displayName: safeDisplayName,
        email: safeEmail || 'verified-account@marksecure.studio',
        photoURL: safePhoto,
        provider,
        organization: safeOrg,
        preferredGradientId: safeGradient,
      };
      setProfile((prev) => ({
        ...fallbackProfile,
        organization: safeOrg || prev?.organization || '',
        preferredGradientId: safeGradient || prev?.preferredGradientId || '',
      }));

      // Firestore rules enforce email_verified == true and valid email matching auth token
      if (!firebaseUser.emailVerified || !safeEmail) {
        return;
      }

      const docPath = `users/${firebaseUser.uid}`;
      const userRef = doc(db, 'users', firebaseUser.uid);

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const existing = snap.data() as UserProfileData;
          const nextOrg = safeOrg || existing.organization || '';
          const nextGradient = safeGradient || existing.preferredGradientId || '';

          await updateDoc(userRef, {
            displayName: safeDisplayName,
            email: safeEmail,
            photoURL: safePhoto,
            provider,
            organization: nextOrg.slice(0, 120),
            preferredGradientId: nextGradient.slice(0, 64),
            updatedAt: serverTimestamp(),
          });

          setProfile({
            ...existing,
            displayName: safeDisplayName,
            email: safeEmail,
            photoURL: safePhoto,
            provider,
            organization: nextOrg,
            preferredGradientId: nextGradient,
          });
        } else {
          const newProfileDoc = {
            uid: firebaseUser.uid,
            displayName: safeDisplayName,
            email: safeEmail,
            photoURL: safePhoto,
            provider,
            organization: safeOrg,
            preferredGradientId: safeGradient,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfileDoc);
          setProfile({
            uid: firebaseUser.uid,
            displayName: safeDisplayName,
            email: safeEmail,
            photoURL: safePhoto,
            provider,
            organization: safeOrg,
            preferredGradientId: safeGradient,
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await syncUserProfile(firebaseUser);
        } catch {
          // Structured error already logged by handleFirestoreError; keep user signed in locally
          const provider = resolveProviderId(firebaseUser);
          setProfile({
            uid: firebaseUser.uid,
            displayName: sanitizeString(
              firebaseUser.displayName || firebaseUser.email?.split('@')[0],
              100,
              'MarkSecure Creator'
            ),
            email: sanitizeString(firebaseUser.email, 254, ''),
            photoURL: sanitizeHttpsUrl(firebaseUser.photoURL),
            provider,
          });
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [syncUserProfile]);

  // Listen to admin-managed /user_controls/{uid} so suspended accounts are gated immediately
  useEffect(() => {
    if (!user || !user.emailVerified || isAdminUser(user)) {
      setIsSuspended(false);
      setSuspensionReason('');
      return;
    }
    const unsub = subscribeToOwnUserControl(user.uid, (control) => {
      if (control?.suspended) {
        setIsSuspended(true);
        setSuspensionReason(
          control.reason ||
            'Your account has been suspended by the MarkSecure Studio administrator due to detected certificate tampering or policy violation.'
        );
      } else {
        setIsSuspended(false);
        setSuspensionReason('');
      }
    });
    return () => unsub();
  }, [user]);

  const signInWithGoogle = useCallback(
    async (options?: { organization?: string; preferredGradientId?: string }) => {
      setAuthError(null);
      setAuthBusy('google.com');
      try {
        const result = await signInWithPopup(auth, googleProvider);
        await syncUserProfile(result.user, {
          provider: 'google.com',
          organization: options?.organization,
          preferredGradientId: options?.preferredGradientId,
        });
      } catch (err) {
        setAuthError(mapAuthError(err, 'google.com'));
      } finally {
        setAuthBusy(null);
      }
    },
    [syncUserProfile]
  );

  const signInWithGithub = useCallback(
    async (options?: { organization?: string; preferredGradientId?: string }) => {
      setAuthError(null);
      setAuthBusy('github.com');
      try {
        const result = await signInWithPopup(auth, githubProvider);
        await syncUserProfile(result.user, {
          provider: 'github.com',
          organization: options?.organization,
          preferredGradientId: options?.preferredGradientId,
        });
      } catch (err) {
        setAuthError(mapAuthError(err, 'github.com'));
      } finally {
        setAuthBusy(null);
      }
    },
    [syncUserProfile]
  );

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setProfile(null);
  }, []);

  const updateUserPreferences = useCallback(
    async (updates: { organization?: string; preferredGradientId?: string }) => {
      if (!auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const nextOrg =
        updates.organization !== undefined
          ? sanitizeString(updates.organization, 120)
          : profile?.organization || '';
      const nextGradient =
        updates.preferredGradientId !== undefined
          ? sanitizeString(updates.preferredGradientId, 64)
          : profile?.preferredGradientId || '';

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              organization: nextOrg,
              preferredGradientId: nextGradient,
            }
          : prev
      );

      if (!auth.currentUser.emailVerified || !auth.currentUser.email) return;

      const docPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);
      try {
        await updateDoc(userRef, {
          organization: nextOrg,
          preferredGradientId: nextGradient,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      }
    },
    [profile]
  );

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        isSuspended,
        suspensionReason,
        authReady,
        authBusy,
        authError,
        clearAuthError,
        signInWithGoogle,
        signInWithGithub,
        signOutUser,
        updateUserPreferences,
        firebaseAuthCallbackUrl,
        firebaseProjectId,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
