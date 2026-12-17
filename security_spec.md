# Scheme Finder — Firestore Security Specification (Phase 0)

## Data Invariants

1. **Default Deny**: Any unmatched path is denied for both read and write.
2. **PII Isolation**: `/users/{userId}` holds email, displayName, and photoURL. Only the verified owner or a verified admin may `get` it; `list` is always denied.
3. **No Self-Assigned Privilege**: Users creating `/users/{userId}` must pass `role == "citizen"`. Admin status is checked exclusively via `/admins/{uid}` or the bootstrapped verified admin email `dharani123dharu@gmail.com` (`email_verified == true`).
4. **Master Gate on Subcollections**: `/users/{userId}/profiles`, `/bookmarks`, and `/posters` require both ownership (`request.auth.uid == userId`), `email_verified == true`, and existence of parent `/users/{userId}`.
5. **Public Catalog Boundaries**: `/schemes/{schemeId}` exposes no PII and allows `get`/`list` only when `resource.data.published == true` (or caller is an admin). Only verified admins may create, update, or delete schemes.
6. **Temporal & Ownership Integrity**: Every `create` requires `createdAt == request.time && updatedAt == request.time` and owner UID matching `request.auth.uid`. Every `update` preserves `createdAt` and owner UID, and requires `updatedAt == request.time`.
7. **Strict Validation Blueprints & Array Bounds**: Every string field enforces exact `.size()` bounds; every list enforces `.size()` and either `.hasOnly(allowlist)` or element-type checks; document IDs match `^[a-zA-Z0-9_\-]+$` (max 128 chars).
8. **Terminal State Locking**: On `/users/{userId}/bookmarks/{schemeId}`, once `status == "approved"`, non-admin updates cannot revert `status` to an earlier stage.
9. **Safe External URLs**: `Scheme.officialUrl` must match `^https://.*$`.

## The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)

1. **Role Escalation on Signup**: `POST /users/alice` with `{ role: "admin", ... }`.
2. **Ghost / Shadow Field Injection**: `POST /users/alice/profiles/default` including `{ isVerified: true }`.
3. **Cross-User Profile Read (PII Leak)**: `GET /users/bob` authenticated as `alice`.
4. **Blanket User Listing**: `LIST /users` authenticated as `alice` or even admin.
5. **Identity Spoofing on Subcollection**: `POST /users/alice/bookmarks/pm-kisan` with `{ userId: "bob", ... }`.
6. **Unverified Admin Email Spoof**: `POST /schemes/hack` with `email: "dharani123dharu@gmail.com"` and `email_verified: false`.
7. **Non-Admin Scheme Tampering**: `DELETE /schemes/ayushman-bharat` authenticated as `alice` (citizen).
8. **Client-Forged Timestamp**: `POST /users/alice/posters/p1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Immutable Field Mutation**: `UPDATE /users/alice/bookmarks/pm-kisan` changing `schemeId` or `createdAt`.
10. **ID Poisoning**: `POST /users/alice/posters/../../admins/alice` or 200-char junk ID.
11. **Value Poisoning / Oversized Payload**: `POST /users/alice/posters/p1` with `svgContent` > 350,000 chars or `javascript:` URL in `Scheme.officialUrl`.
12. **Terminal State Reversion**: `UPDATE /users/alice/bookmarks/pm-kisan` changing `status` from `"approved"` back to `"applied"` as non-admin.
