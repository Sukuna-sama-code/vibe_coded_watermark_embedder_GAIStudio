/**
 * Phase 0 Security Test Specification for MarkSecure Studio Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads against /users/{userId}.
 *
 * Run against the Firebase Emulator Suite when testing locally:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read of User Profile',
    operation: 'get',
    auth: null,
    path: '/users/user_a',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User PII Read Attempt',
    operation: 'get',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    path: '/users/user_a',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'User Directory Enumeration (list)',
    operation: 'list',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Write Attempt',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: false },
    path: '/users/user_a',
    payload: {
      uid: 'user_a',
      displayName: 'Alice',
      email: 'a@example.com',
      provider: 'google.com',
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Create (uid mismatch)',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users/user_a',
    payload: {
      uid: 'user_b',
      displayName: 'Spoofed',
      email: 'a@example.com',
      provider: 'google.com',
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path Variable ID Poisoning',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users/invalid$id!chars',
    payload: {
      uid: 'user_a',
      displayName: 'Alice',
      email: 'a@example.com',
      provider: 'google.com',
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow Field Injection on Create (isAdmin)',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users/user_a',
    payload: {
      uid: 'user_a',
      displayName: 'Alice',
      email: 'a@example.com',
      provider: 'google.com',
      isAdmin: true,
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Shadow Field Injection on Update (ghost key)',
    operation: 'update',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users/user_a',
    payload: {
      displayName: 'Alice Updated',
      role: 'superadmin',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable Field Mutation (createdAt tamper)',
    operation: 'update',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users/user_a',
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users/user_a',
    payload: {
      uid: 'user_a',
      displayName: 'Alice',
      email: 'a@example.com',
      provider: 'google.com',
      createdAt: new Date(0),
      updatedAt: new Date(0),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value & Size Poisoning (organization > 120 chars)',
    operation: 'update',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users/user_a',
    payload: {
      organization: 'X'.repeat(5000),
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Invalid Provider Enum Injection',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    path: '/users/user_a',
    payload: {
      uid: 'user_a',
      displayName: 'Alice',
      email: 'a@example.com',
      provider: 'untrusted.provider',
      createdAt: 'SERVER_TIMESTAMP',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expected: 'PERMISSION_DENIED',
  },
];
