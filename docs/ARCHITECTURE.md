# ProjectSphere — V2.0 System Architecture

**Product Identity:** ProjectSphere — *Where Ideas Meet Innovation.*

## 1. Hybrid Three-Ecosystem Model

ProjectSphere unifies three interconnected ecosystems on a single verified user identity without requiring duplicate accounts:

1. **Institutional Ecosystem**
   - Multi-tenant universities, colleges, and incubators (`institutions` -> `departments` -> `memberships`).
   - Structured student-teacher mentorship, project proposal approvals, coursework submissions, official rubric evaluations, and institution-scoped analytics.
2. **Global Collaboration Ecosystem**
   - Cross-institution teams, independent developers (`independent` without institutional membership), skill-based teammate matching, Kanban sprint boards, milestone tracking, and verified public portfolios.
3. **Innovation & Investor Ecosystem**
   - Owner-controlled pitch narratives, sanitized global discovery via `publicProjectIndex`, investor bookmarks (`investorInterests`), founder contact channels (`conversations`), and structured pitch meeting requests (`meetings`).

## 2. Multi-Tenant Data & Isolation Architecture

- **Multi-Membership Identity:** A user (`/users/{uid}`) may hold zero memberships (independent developer/investor) or multiple active `/memberships/{institutionId}_{uid}` records across universities with distinct scoped roles (`student`, `teacher`, `faculty`, `institution_admin`, `mentor`).
- **Tenant Isolation:** Institutional projects (`visibility == 'institution'`) validate caller membership via Firestore Security Rules (`hasActiveInstitutionMembership(proj.institutionId)` or legacy `institutionId` match) so users outside that tenant cannot query or inspect institutional drafts.
- **Sanitized Public Projection:** Publicly approved projects maintain a stripped projection in `/publicProjectIndex/{projectId}` containing only non-sensitive showcase metadata (`title`, `shortDescription`, `category`, `stage`, `techStack`, `requiredSkills`, `ownerName`, `institutionName`, `progressPercent`, `imageUrl`, `updatedAt`). Private files, confidential specs, user emails, and official grades are never written to `publicProjectIndex`.

## 3. Controlled Project Visibility & Granular Permissions

Every project enforces four primary visibility modes:
- `private` — Owner, assigned mentor, and explicit project members only.
- `institution` — Verified members of the project's tenant `institutionId`, project members, and faculty/admin governance.
- `selected_investors` — Project members plus explicitly authorized `sharedInvestorIds`.
- `public` — Discoverable globally once `approvalStatus == 'approved'`.

Inside `/projects/{projectId}/members/{memberId}`, each member holds granular ABAC flags (`viewDetails`, `viewFiles`, `editDetails`, `manageMembers`, `manageTasks`, `uploadFiles`, `viewProgress`, `submitEvaluations`, `manageSharing`) evaluated consistently on both client guards and Firestore Security Rules.

## 4. Server-Side AI & Security Boundary

- Express (`server.ts`) acts as the authenticated API gateway on port 3000.
- All `/api/ai/*` and `/api/projects/validate-policy` endpoints verify Firebase ID tokens cryptographically against Google's RS256 x509 certificates, apply sliding-window per-user rate limiting (20 req/min), validate payloads with Zod, and keep `GEMINI_API_KEY` strictly on the server.
- AI evaluations and mentor suggestions carry explicit advisory disclaimers and cannot write official grades or investor endorsements.
