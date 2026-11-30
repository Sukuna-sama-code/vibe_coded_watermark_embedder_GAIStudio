# MarkSecure Studio — Firestore Security Specification

## Collections & Access Matrix

| Collection | Create | Get | List | Update | Delete |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/users/{userId}` | Verified Owner (`uid == auth.uid`, `email == auth.token.email`, server timestamps) | Verified Owner OR Verified Admin | Verified Admin only | Verified Owner only (immutable `uid`, `createdAt`; strict field allowlist) | Verified Owner only |
| `/issued_certificates/{certDocId}` | Verified User (`issuerUid == auth.uid`, `status == 'active'`, server timestamps) | Any Verified User (non-PII verification cross-check) | Verified Admin OR Owning Issuer (`issuerUid == auth.uid`) | Verified Admin OR Owning Issuer (`status`, `updatedAt` only; once `revoked`, only Admin can reinstate) | Verified Admin only |
| `/forensic_alerts/{alertId}` | Verified User (self-attributed: `actorUid == auth.uid`, `actorEmail == auth.token.email`, `status == 'open'`) | Verified Admin only | Verified Admin only | Verified Admin only (`status`, `adminNote`, `updatedAt` only; immutable actor & verdict fields) | Verified Admin only |
| `/user_controls/{userId}` | Verified Admin only | Verified Owner (read own suspension status) OR Verified Admin | Verified Admin only | Verified Admin only (`suspended`, `reason`, `flaggedCount`, `updatedBy`, `updatedAt` only) | Verified Admin only |

## Security Invariants (Eight Pillars)
1. **Default Deny**: Global `match /{document=**}` denies all unspecified paths.
2. **Verified Admin Identity**: `isAdmin()` verifies both `request.auth.token.email_verified == true` and exact email match (`nsmxa45vikram@gmail.com`) without `get()`/`exists()` inside `allow list`.
3. **Self-Attribution Anti-Spoofing**: Users reporting forensic alerts cannot spoof `actorUid` or `actorEmail` to blame another user; rules force `incoming().actorUid == request.auth.uid` and `incoming().actorEmail == request.auth.token.email`.
4. **Privilege Escalation Prevention**: Suspension state lives in `/user_controls/{userId}` (not `/users/{userId}`), preventing suspended users from clearing their own suspension flag.
5. **Terminal State Lock**: Once an issued certificate is `revoked`, a standard issuer cannot silently reactivate it — only Admin can.
6. **PII Isolation**: `/forensic_alerts` (containing `actorEmail`) and `/users` listings are strictly inaccessible to non-admin accounts. `/issued_certificates` omits personal email addresses entirely.
