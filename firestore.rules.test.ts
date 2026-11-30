/**
 * MarkSecure Studio — Firestore Security Rules Adversarial Test Matrix ("Dirty Dozen")
 * Covers UserProfile, IssuedCertificate, ForensicAlert, and UserControl invariants.
 */

export interface SecurityTestCase {
  id: string;
  collection: string;
  actor: 'anonymous' | 'verified_user' | 'other_user' | 'verified_admin';
  operation: 'create' | 'get' | 'list' | 'update' | 'delete';
  expected: 'ALLOW' | 'DENY';
  rationale: string;
}

export const FIRESTORE_RULES_TEST_MATRIX: SecurityTestCase[] = [
  {
    id: 'DD-01',
    collection: '/users/{userId}',
    actor: 'anonymous',
    operation: 'get',
    expected: 'DENY',
    rationale: 'Unauthenticated clients cannot read private user profiles.',
  },
  {
    id: 'DD-02',
    collection: '/users/{userId}',
    actor: 'other_user',
    operation: 'list',
    expected: 'DENY',
    rationale: 'Standard users cannot enumerate other users in /users.',
  },
  {
    id: 'DD-03',
    collection: '/users/{userId}',
    actor: 'verified_admin',
    operation: 'list',
    expected: 'ALLOW',
    rationale: 'Verified admin can list registered users for the Security Monitor.',
  },
  {
    id: 'DD-04',
    collection: '/forensic_alerts/{alertId}',
    actor: 'verified_user',
    operation: 'create',
    expected: 'ALLOW',
    rationale: 'Verified user session can log a self-attributed open forensic alert.',
  },
  {
    id: 'DD-05',
    collection: '/forensic_alerts/{alertId}',
    actor: 'verified_user',
    operation: 'create',
    expected: 'DENY',
    rationale: 'Spoofing actorUid or actorEmail to frame another account is denied.',
  },
  {
    id: 'DD-06',
    collection: '/forensic_alerts/{alertId}',
    actor: 'verified_user',
    operation: 'list',
    expected: 'DENY',
    rationale: 'Non-admin users cannot read or list forensic alerts containing actor PII.',
  },
  {
    id: 'DD-07',
    collection: '/forensic_alerts/{alertId}',
    actor: 'verified_user',
    operation: 'update',
    expected: 'DENY',
    rationale: 'Culprit cannot dismiss or mark their own forensic alert resolved.',
  },
  {
    id: 'DD-08',
    collection: '/forensic_alerts/{alertId}',
    actor: 'verified_admin',
    operation: 'update',
    expected: 'ALLOW',
    rationale: 'Verified admin can update status and adminNote while preserving immutable fields.',
  },
  {
    id: 'DD-09',
    collection: '/user_controls/{userId}',
    actor: 'verified_user',
    operation: 'update',
    expected: 'DENY',
    rationale: 'Suspended user cannot clear their own suspended flag in /user_controls.',
  },
  {
    id: 'DD-10',
    collection: '/user_controls/{userId}',
    actor: 'verified_user',
    operation: 'get',
    expected: 'ALLOW',
    rationale: 'Signed-in user can read their own /user_controls doc to enforce suspension gate.',
  },
  {
    id: 'DD-11',
    collection: '/user_controls/{userId}',
    actor: 'verified_admin',
    operation: 'create',
    expected: 'ALLOW',
    rationale: 'Verified admin can create or update suspension records for flagged users.',
  },
  {
    id: 'DD-12',
    collection: '/issued_certificates/{certDocId}',
    actor: 'verified_user',
    operation: 'update',
    expected: 'DENY',
    rationale: 'Non-admin issuer cannot reactivate a certificate once status is revoked.',
  },
];
