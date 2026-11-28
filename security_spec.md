# Firestore Security Specification

## Data Invariants
1. Public visitors can read `building`, `flats`, and `gallery`, and can ONLY create new documents in `enquiries` with `status == 'New'` and `createdAt == request.time`.
2. Public visitors and non-admin signed-in users can NEVER read, list, update, or delete `enquiries` or `privateConfig` (PII isolation).
3. All document writes must pass strict `hasAll` and `hasOnly` key allowlists, explicit type checks, and bounded string/array size limits.
4. `createdAt` is immutable on update and must equal `request.time` on creation; `updatedAt` must equal `request.time` on update.
5. Admin access requires `request.auth != null && request.auth.token.email_verified == true` and either an existing `/admins/$(request.auth.uid)` document or verified primary owner email (`pratikumar9119@gmail.com`).
6. Uploaded files in `/uploads/{uploadId}` are readable publicly only when `showOnWebsite == true`; all listing/reading of private uploads and all creates/updates/deletes require verified admin authorization.

## Adversarial Test Cases (Dirty Dozen)
1. Unauthenticated read on `/enquiries/{id}` -> PERMISSION_DENIED
2. Unauthenticated list on `/enquiries` -> PERMISSION_DENIED
3. Unauthenticated read on `/privateConfig/notifications` -> PERMISSION_DENIED
4. Non-admin authenticated read on `/enquiries/{id}` -> PERMISSION_DENIED
5. Public enquiry creation with forged `status: "Closed"` -> PERMISSION_DENIED
6. Public enquiry creation with backdated `createdAt` -> PERMISSION_DENIED
7. Public enquiry creation with ghost field `isAdmin: true` -> PERMISSION_DENIED
8. Public enquiry creation with 500KB `message` string -> PERMISSION_DENIED
9. Non-admin write to `/flats/{flatId}` -> PERMISSION_DENIED
10. Non-admin write to `/building/profile` -> PERMISSION_DENIED
11. Unverified email user attempting admin write -> PERMISSION_DENIED
12. Invalid path ID containing forbidden characters on `/flats/{flatId}` -> PERMISSION_DENIED
13. Unauthenticated read of private `/uploads/{uploadId}` where `showOnWebsite == false` -> PERMISSION_DENIED
