# ProjectSphere — Where Ideas Meet Innovation

An AI-powered project collaboration and innovation ecosystem connecting **Students**, **Teachers**, **Faculty Members**, **Investors**, and **Administrators** in one unified full-stack web application.

## 1. Completed Features

- **Role-Based Dashboards & Governance**:
  - **Student**: Project stats, tasks, deadlines, team invitations, announcements, public portfolio showcase.
  - **Teacher / Mentor**: Assigned student teams, deliverable submissions, rubric grading & official evaluations, mentoring schedules.
  - **Faculty**: Department creation, institutional project approvals, teacher verification approvals, innovation announcements.
  - **Investor**: Non-custodial deal discovery over owner-authorized public/shared projects, bookmarks, pitch requests, founder meeting scheduling.
  - **Admin**: Full user role promotion/suspension, institution verification, moderation report resolution, audit log inspection, showcase catalog seeding, and workspace role-perspective preview.
- **Project Management Studio**: Full CRUD projects, stage/visibility controls, Kanban task board (`todo`, `in_progress`, `review`, `done`), milestones, Firebase Storage file uploads & external links, discussion threads, deliverable submissions, and official evaluations.
- **Collaboration & Real-Time Messaging**: Teammate skill search, deterministic project invites & join requests, team creation, live Firestore-backed direct/project messaging, and live notification feed.
- **AI Innovation Studio (Server-Side Gemini API)**:
  - **Project Idea & Blueprint Generator**: Structured JSON architecture, tech stack, database design, phased milestones, and risks.
  - **24/7 AI Project Mentor**: Context-aware engineering and product Q&A.
  - **AI Team Matchmaker**: Skill-ranked collaborator suggestions from approved platform profiles.
  - **AI Preliminary Reviewer**: Technical feasibility and completeness review (explicitly labeled preliminary, never replaces faculty grading).
- **Responsive Dual Theme UI**: Midnight Studio Dark Mode (`#0B1020`) and Crisp Daylight Light Mode toggled across marketing pages and authenticated workspaces.

## 2. Architecture

- **Frontend (`/src`)**: React 19, TypeScript, Tailwind CSS v4, React Router (`react-router-dom`), React Hook Form + Zod, Recharts, Lucide React.
- **Backend (`/server.ts`)**: Express server with Vite middleware in dev (`npm run dev`), static bundle serving in production, cryptographic Firebase ID token verification against Google x509 certs, sliding-window per-UID rate limiting, Zod request validation, and server-side Gemini `@google/genai` (`ai.interactions.create` with `gemini-4-hydrogen`).
- **Database & Security**:
  - `firebase-blueprint.json`: Normalized Firestore schema across `users`, `users/{uid}/private`, `institutions`, `departments`, `projects` (+ `members`, `tasks`, `milestones`, `files`, `discussions`, `submissions`, `evaluations`), `teams`, `collaborationRequests`, `conversations` (+ `messages`), `notifications`, `investorInterests`, `meetings`, `announcements`, `reports`, `auditLogs`, and `admins`.
  - `firestore.rules` & `storage.rules`: Default-deny rules with email verification enforcement, zero self-role-escalation, strict schema allowlists, PII isolation, investor confidentiality gates, and terminal state locking.

## 3. Environment Variables

Configure these variables in your runtime secrets (see `.env.example`):

- `GEMINI_API_KEY`: Required server-side key for Google Gemini AI Studio routes (`/api/ai/*`). Never expose in `VITE_*` variables.
- `APP_URL`: Public URL of the deployed application.

## 4. Firebase Configuration

- Provisioned config lives in `firebase-applet-config.json` (using explicit `firestoreDatabaseId` for Firestore Enterprise compatibility).
- **Authentication Providers**:
  - Google Sign-In is enabled by default.
  - Email/Password Sign-In & Registration are fully wired in the UI; enable the **Email/Password** sign-in provider in **Firebase Console → Authentication → Sign-in method** to allow email/password accounts alongside Google Sign-In.
- **Bootstrap Admin**: Signing in with verified email `kulkarnirhugved@gmail.com` automatically initializes administrator access.

## 5. Setup & Running Locally

```bash
npm install
npm run dev
```

For production builds:

```bash
npm run build
```

## 6. Verification & Testing

- **TypeScript check**: `npm run lint` (`tsc --noEmit`)
- **Security Rules ESLint**: `npx eslint firestore.rules`
- **Security Invariant Tests**: `npx tsx --test firestore.rules.test.ts`
