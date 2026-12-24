# MESS MANAGER Security Specification

## 1. Data Invariants
1. Every document across all 8 collections (`messSettings`, `messMembers`, `messMeals`, `messDeposits`, `messBazars`, `messRiceLogs`, `messNotices`, `messComplaints`) MUST contain `ownerId` strictly matching `request.auth.uid`.
2. Unauthenticated users or users with `email_verified != true` cannot read or write any Firestore document.
3. All `list` queries MUST enforce `resource.data.ownerId == request.auth.uid` on the server rules side (never delegating filtering to client).
4. All string fields enforce explicit `.size()` upper bounds synchronized with `firebase-blueprint.json` and `LIMITS` in `src/utils/calculations.ts`.
5. All document IDs match `^[a-zA-Z0-9_-]+$` and length `<= 128`.
6. `ownerId` and `createdAt` are immutable after document creation.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Member Create**: `{ ownerId: "victim-uid", name: "Eve", ... }`
2. **Unverified Email Write**: Auth token has `email_verified: false` attempting `messSettings` write
3. **Shadow Field Injection on Bazar Create**: `{ ownerId: "<uid>", ..., isApproved: true }`
4. **Cross-Owner List Query**: Querying `messDeposits` without `where('ownerId', '==', uid)`
5. **OwnerId Hijack on Update**: Updating `messMembers/{id}` with `{ ownerId: "other-uid" }`
6. **Negative Deposit Amount**: `{ ownerId: "<uid>", amount: -5000, ... }`
7. **Oversized String Poisoning**: `{ name: "A".repeat(500), ... }`
8. **Malformed Document ID**: Creating `/messBazars/bad id with spaces!!!`
9. **Fake Timestamp Forgery**: `{ createdAt: "2020-01-01T00:00:00Z" }` instead of `request.time`
10. **Invalid Enum Role**: `{ role: "SuperAdmin" }` on `messMembers`
11. **Value Poisoning on Update**: Updating `messComplaints/{id}` with `{ status: 12345 }`
12. **PII Cross-Tenant Read**: User B attempting `get` on User A's `/messMembers/{memberId}` (contains phone/email)
