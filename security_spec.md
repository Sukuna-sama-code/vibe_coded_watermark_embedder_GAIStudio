# Security Specification — MarkSecure Studio Firestore Rules

## 1. Data Invariants
1. **Strict PII Ownership**: Every `/users/{userId}` document contains PII (`email`, `displayName`, `photoURL`) and may only be read (`get`), created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **No Directory Enumeration**: Listing `/users` (`allow list`) is strictly denied for all clients so user emails and UIDs cannot be scraped.
3. **Identity & Temporal Integrity**: On creation, `uid == request.auth.uid == userId`, `createdAt == request.time`, and `updatedAt == request.time`. On update, `uid` and `createdAt` are strictly immutable and `updatedAt == request.time`.
4. **Strict Schema Enforcement**: Only fields declared in `firebase-blueprint.json` are permitted (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update). Every string field enforces `.size()` limits and regex patterns verbatim from `firebase-blueprint.json`.
5. **No Privilege Escalation**: No client-writable `role`, `isAdmin`, or shadow fields are accepted.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Anonymous client calls `get(/users/user_a)`.
2. **Cross-User PII Read**: Authenticated `user_b` calls `get(/users/user_a)`.
3. **Collection Scrape (`list`)**: Authenticated `user_a` calls `list(/users)`.
4. **Unverified Email Spoofing**: User with `email_verified: false` attempts `create(/users/user_a)`.
5. **Identity Spoofing on Create**: Authenticated `user_a` tries to create `/users/user_a` with `{ uid: "user_b", ... }`.
6. **Document ID Poisoning**: Authenticated `user_a` tries to create `/users/../../evil$id` (fails `isValidId`).
7. **Shadow Field Injection (Create)**: Create payload includes undocumented ghost field `isAdmin: true` or `role: "superadmin"`.
8. **Shadow Field Injection (Update)**: Update payload includes ghost field `isVerified: true` alongside valid `displayName`.
9. **Immutable Field Mutation**: Update attempts to change `createdAt` or `uid`.
10. **Client Timestamp Forgery**: Create or update submits a forged client timestamp instead of `request.time`.
11. **Value & Size Poisoning**: Update sets `organization` to a 5,000-character string (exceeds `maxLength: 120`) or invalid type (`12345`).
12. **Invalid Provider Enum**: Create or update sets `provider: "custom-hack"` outside `["google.com", "github.com"]`.
