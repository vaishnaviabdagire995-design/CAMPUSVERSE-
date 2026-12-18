# CAMPUSVERSE Security Specification

## 1. Data Invariants
1. Admin email allowlist (`/adminConfig/allowlist`) is readable and writable exclusively by verified administrators (`email_verified == true` and email is either the bootstrapped primary admin or present in `adminConfig/allowlist.data.emails`). Ordinary visitors and non-admin signed-in users cannot list or read admin emails.
2. Public campus collections (`/rooms`, `/checkpoints`, `/locations`, `/announcements`) are readable by visitors without leaking PII, and writable only by verified administrators with strict field allowlists (`hasOnly`), bounded string sizes, valid floor ranges (`0 <= floor <= 6`), and server-enforced timestamps (`request.time`).
3. Every single-document operation validates document IDs via `^[a-zA-Z0-9_\-]+$` (<= 128 chars).
4. Update operations enforce `updatedBy == request.auth.uid` and `updatedAt == request.time`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Unauthenticated create on `/announcements/fake1` -> PERMISSION_DENIED
2. Non-admin authenticated user create on `/rooms/rm999` -> PERMISSION_DENIED
3. Unverified email (`email_verified: false`) matching admin email writing to `/adminConfig/allowlist` -> PERMISSION_DENIED
4. Visitor `get` or `list` on `/adminConfig/allowlist` -> PERMISSION_DENIED
5. Admin create on `/rooms/rm304` with ghost field `isSuperUser: true` -> PERMISSION_DENIED
6. Admin create on `/rooms/rm304` with invalid floor `floor: 99` -> PERMISSION_DENIED
7. Admin create on `/announcements/a1` with spoofed `updatedAt` in the past instead of `request.time` -> PERMISSION_DENIED
8. Admin create on `/announcements/a1` with `title` exceeding 140 chars -> PERMISSION_DENIED
9. Admin create on `/checkpoints/cp1` with invalid document ID `../../etc/passwd` -> PERMISSION_DENIED
10. Admin update on `/adminConfig/allowlist` with >50 emails -> PERMISSION_DENIED
11. Admin create on `/locations/loc1` with `updatedBy` spoofed to another UID -> PERMISSION_DENIED
12. Unauthenticated or non-admin delete on `/checkpoints/QR-GF-MAIN` -> PERMISSION_DENIED
