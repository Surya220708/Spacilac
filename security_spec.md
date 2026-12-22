# Spacilac Frontline — Firestore Security Specification

## 1. Data Invariants
1. User profiles (`/users/{userId}`) are strictly owner-readable and owner-writable; users cannot list other user profiles or escalate privileges.
2. Every operational document belongs to `workspaceId == "spacilac-in"` and enforces `request.auth != null && request.auth.token.email_verified == true`.
3. Every document ID matches `^[a-zA-Z0-9_\-]+$` and is `<= 128` characters.
4. Doctors cannot exceed `annualPacksDispensed > annualQuota` (UCPMP 12-pack cap hard stop enforced in client logic AND Firestore rule bounds: `annualPacksDispensed <= 12`).
5. DCRs must specify `samplesDispensed >= 0 && samplesDispensed <= 12`, `brandsDetailed.size() <= 6`, and valid `createdByUid == request.auth.uid` on create.
6. Compliance logs (`/complianceLogs/{logId}`) are append-only (no update/delete by standard users; admins only).
7. Timestamps (`createdAt`, `updatedAt`) strictly match `request.time`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/reps` -> `PERMISSION_DENIED`.
2. Unverified email (`email_verified: false`) attempting write to `/dcrs` -> `PERMISSION_DENIED`.
3. User A attempting to read/write `/users/userB` -> `PERMISSION_DENIED`.
4. Shadow field injection (`{ ..., isSuperAdmin: true }`) on `/dcrs` create -> `PERMISSION_DENIED`.
5. Poisoned ID (`"a".repeat(200)`) on `/doctors/{id}` create -> `PERMISSION_DENIED`.
6. Sample cap bypass (`annualPacksDispensed: 13`) on `/doctors/{id}` update -> `PERMISSION_DENIED`.
7. Spoofed `createdByUid` mismatch on `/dcrs` create -> `PERMISSION_DENIED`.
8. Oversized transcript string (`> 1000` chars) on `/dcrs` create -> `PERMISSION_DENIED`.
9. Unbounded `brandsDetailed` array (`> 6` items) on `/dcrs` create -> `PERMISSION_DENIED`.
10. Backdated/forged `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
11. Unauthorized modification of `complianceLogs` audit trail -> `PERMISSION_DENIED`.
12. Query without `workspaceId == "spacilac-in"` constraint on `allow list` -> `PERMISSION_DENIED`.

## 3. Verification
Security rules are linted via `@firebase/eslint-plugin-security-rules` and verified prior to deployment.
