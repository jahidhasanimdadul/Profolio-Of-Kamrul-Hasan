# Security Specification (Firestore Rules)

## 1. Data Invariants
1. Portfolio document lives strictly at `/portfolio/main`; arbitrary document IDs and `list` queries on `/portfolio` are denied.
2. Only verified admin users (`email_verified == true` and either the bootstrapped owner email or an entry in `/admins/{uid}`) may create, update, or delete `/portfolio/main`.
3. Every write to `/portfolio/main` must include `updatedBy == request.auth.uid` and `updatedAt == request.time`, pass strict `hasAll`/`hasOnly` field allowlisting, and stay within array/string size caps.
4. Only the verified primary admin may list `/admins` or `/adminRequests`, create/delete `/admins/{uid}`, or approve/reject `/adminRequests/{uid}`.
5. Any Google-verified user may submit a single `/adminRequests/{uid}` for their own UID only (`uid == request.auth.uid`, `email == request.auth.token.email`, `status == 'pending'`, `requestedAt == request.time`).
6. Approving an `/adminRequests/{uid}` must atomically create `/admins/{uid}` (`existsAfter`), and once `status` leaves `'pending'` it cannot be altered again (terminal state lock).

## 2. Dirty Dozen Attack Payloads
1. Unauthenticated `setDoc` on `/portfolio/main` -> `PERMISSION_DENIED`
2. Authenticated non-admin user `updateDoc` on `/portfolio/main` -> `PERMISSION_DENIED`
3. Spoofed email claim with `email_verified: false` -> `PERMISSION_DENIED`
4. Shadow update adding an undocumented ghost key (`isAdminOverride: true`) -> `PERMISSION_DENIED`
5. Identity spoofing (`updatedBy` set to another UID) -> `PERMISSION_DENIED`
6. Client-forged `updatedAt` timestamp (`new Date()`) instead of `request.time` -> `PERMISSION_DENIED`
7. Oversized `profile.name` (> 120 chars) or empty `profile.name` -> `PERMISSION_DENIED`
8. Applicant creating `/adminRequests/{uid}` with `status: 'approved'` instead of `'pending'` -> `PERMISSION_DENIED`
9. Applicant creating `/adminRequests/{otherUid}` or spoofing another user's `email` -> `PERMISSION_DENIED`
10. Non-primary user trying to `list` `/adminRequests` (applicant PII scraping) -> `PERMISSION_DENIED`
11. Self-promotion creating `/admins/{callerUid}` as a non-primary user -> `PERMISSION_DENIED`
12. Non-atomic approval updating `/adminRequests/{uid}` to `'approved'` without creating `/admins/{uid}` -> `PERMISSION_DENIED`
