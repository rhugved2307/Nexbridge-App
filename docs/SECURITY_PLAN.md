# ProjectSphere — Security Implementation Plan

## 1. Eight Pillars of Hardened Firestore Rules (`firestore.rules`)

1. **Default-Deny Catch-All**: `match /{document=**} { allow read, write: if false; }` at the top of `match /databases/{database}/documents`.
2. **Verified Identity Gate**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Zero Self-Escalation**: Users creating `/users/{uid}` can only initialize as `student` (or `developer`) with `approvalStatus: 'approved'` (for standard accounts) or `pending` when requesting privileged roles. Privileged elevations require `isAdmin()` (or `isFaculty()` for teachers) and log to `/auditLogs`.
4. **PII Split Collection**: `email` and `phone` live exclusively under `/users/{uid}/private/info` readable only by `isOwner(uid) || isAdmin()`.
5. **Multi-Tenant Membership Isolation**: `/memberships/{membershipId}` enforces deterministic IDs (`${institutionId}_${uid}`), prevents non-admins from self-approving privileged institutional roles, and scopes `visibility == 'institution'` projects strictly to active tenant members.
6. **Granular Project Permissions & Master Gate**: All project subcollections (`members`, `tasks`, `milestones`, `files`, `discussions`, `submissions`, `evaluations`) validate parent project existence and caller membership/role via `get(...)` and `exists(...)`.
7. **Sanitized Public Projection (`/publicProjectIndex/{projectId}`)**: Only stores non-sensitive public fields when the parent project is both `visibility == 'public'` and `approvalStatus == 'approved'`.
8. **Strict Schemas, Immutability, Temporal Integrity & Terminal Locks**: Every collection uses `isValid[Entity](incoming())` on both `create` and `update`, verifies `createdAt == request.time` / `updatedAt == request.time`, locks immutable keys (`ownerId`, `projectId`, `createdAt`), and prevents non-admin mutation of terminal states (`Archived`, `evaluated`, `resolved`).

## 2. Storage & API Safeguards

- `storage.rules` enforces verified user auth, 15 MB max file size on project assets, 5 MB max on avatars, and safe content-type allowlists.
- `server.ts` verifies Firebase ID tokens via Google RS256 certificates, enforces Zod input validation, rate limits AI calls (20/min per UID), never exposes `GEMINI_API_KEY`, and sanitizes external URLs (`sanitizeHttpUrl`) across the frontend to block `javascript:` / `data:` URIs.
- Automated verification includes `@firebase/eslint-plugin-security-rules` linting (`npx eslint firestore.rules`) and `firestore.rules.test.ts` covering adversarial payloads.
