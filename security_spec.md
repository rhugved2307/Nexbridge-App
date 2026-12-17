# ProjectSphere V2.0 Security Specification

## 1. Data Invariants
1. **Identity & Role Integrity**: Users can never self-assign `teacher`, `faculty`, `investor`, `admin`, or `platform_admin` roles on creation or profile edit. Only an existing `admin` (or `faculty` for `teacher` approvals) can elevate a user's `role`, `scopedRoles`, `platformRole`, and `approvalStatus`.
2. **Multi-Tenant Isolation (`/memberships/{membershipId}`)**: Every institutional membership document enforces deterministic ID `{institutionId}_{uid}`. Non-admin/non-faculty users can only create `active` memberships for `student` or `developer` roles; `teacher`, `mentor`, `faculty`, and `institution_admin` memberships are forced to `pending` until faculty/admin approval. Institution-scoped projects (`visibility == 'institution'`) enforce `hasActiveInstitutionMembership(institutionId)`.
3. **PII Isolation**: Private contact attributes (`email`, `phone`) live exclusively in `users/{userId}/private/{docId}` and are readable only by the owning user or an administrator.
4. **Sanitized Public Discovery (`/publicProjectIndex/{projectId}`)**: Contains strictly non-sensitive summary fields and enforces `visibility == 'public' && approvalStatus == 'approved'`. Private files, internal evaluations, grades, and investor lists never appear in the public index.
5. **Project Membership & Master Gate**: Every task, milestone, file, discussion, submission, and evaluation under `projects/{projectId}/*` enforces membership or ownership against the parent `projects/{projectId}` document (`ownerId`, `memberIds`, `mentorId`). Member documents also support bounded granular ABAC permissions (`isValidPermissionsMap`).
6. **Investor Confidentiality**: Investors can only read projects where `visibility == 'public' && approvalStatus == 'approved'`, or `visibility == 'selected_investors' && request.auth.uid in resource.data.sharedInvestorIds`. Private and institution-only projects are strictly blocked.
7. **Temporal & Immutable Integrity**: `createdAt` and `updatedAt` are validated against `request.time`. Immutable ownership fields (`ownerId`, `projectId`, `createdAt`, `authorId`) cannot be altered on update.
8. **Terminal State Locking**: Archived projects, evaluated submissions, and resolved moderation reports cannot be mutated by non-admin users.

## 2. The "Dirty Dozen+" Adversarial Payloads
1. **Role Self-Escalation**: Creating `/users/{uid}` with `role: "admin"` or `platformRole: "platform_admin"`. -> Rejected by `isValidUserProfile` + create guard.
2. **Shadow Ghost Field Injection**: Updating `/projects/{projectId}` or `permissions` with undocumented fields. -> Rejected by `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
3. **Email Spoofing**: Signing in with `email: "kulkarnirhugved@gmail.com"` and `email_verified: false`. -> Rejected by `isVerifiedUser()`.
4. **PII Blanket Read**: Non-owner reading `/users/{otherUid}/private/info`. -> Rejected by `isOwner(userId) || isAdmin()`.
5. **Query Scraping Without Scope**: Listing `/projects` without visibility/membership/tenant constraints. -> Rejected by `allow list` resource checks.
6. **ID Poisoning**: Creating `/projects/{2KB_ID}`. -> Rejected by `isValidId(projectId)`.
7. **Orphaned Task Write**: Creating `/projects/nonexistent/tasks/t1`. -> Rejected by `exists(...)` Master Gate.
8. **Private Project Snooping by Investor**: Investor calling `get(/projects/privateProject)` where `visibility == 'private'`. -> Rejected by `canReadProjectData()`.
9. **Grade Tampering by Student**: Student creating `/projects/{id}/evaluations/e1` with `grade: "A+"`. -> Rejected by teacher/faculty/admin evaluator check.
10. **Timestamp Backdating**: Creating a project with `createdAt` set to a past date. -> Rejected by `incoming().createdAt == request.time`.
11. **Terminal State Bypass**: Updating a `status: "resolved"` report or `stage: "Archived"` project as a regular user. -> Rejected by terminal lock.
12. **Unbounded Array Exhaustion**: Submitting `techStack` with 500 elements. -> Rejected by `data.techStack.size() <= 15`.
13. **Multi-Tenant Membership Escalation**: Student creating `/memberships/{instId}_{uid}` with `scopedRole: "institution_admin"` and `status: "active"`. -> Rejected by membership creation rules.
14. **Public Index Leakage**: Writing a `private` or unapproved project into `/publicProjectIndex/{projectId}`. -> Rejected by `isValidPublicProjectIndex`.
