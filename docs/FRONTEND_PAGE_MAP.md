# ProjectSphere — Frontend Page Map

## Public & Authentication Routes (`PublicLayout`)
- `/` — `LandingPage`: Obsidian + solar-orange hero, ecosystem overview, live capability bento, featured engineering prototypes.
- `/about` — `AboutPage`: Hybrid 3-ecosystem thesis, trust & governance architecture.
- `/features` — `FeaturesPage`: Interactive capability breakdown across Project Studio, AI Suite, Governance, and Investor Portal.
- `/contact` — `ContactPage`: Institutional & venture fund inquiry workflow backed by `/api/contact`.
- `/login` — `LoginPage`: Split-screen SaaS authentication with Google Sign-In and Email/Password.
- `/register` — `RegisterPage`: Role-aware onboarding (`student`, `developer`, `teacher`, `faculty`, `investor`) + institution fields.
- `/forgot-password` — `ForgotPasswordPage`: Firebase password reset flow.

## Authenticated Workspace Routes (`AppLayout` + `ProtectedRoute`)
- `/dashboard` — `DashboardPage`: Role-routed dashboards (`StudentDashboard`, `TeacherDashboard`, `FacultyDashboard`, `InvestorDashboard`, `AdminDashboard`) with live Recharts analytics.
- `/discover` — `ProjectDiscoveryPage`: Global project catalog reading sanitized `publicProjectIndex` + authorized projects, instant search, category & stage filters.
- `/projects/new` — `ProjectCreatePage`: Structured project creation with inline Gemini AI Blueprint prefill and 4-mode visibility selector.
- `/projects/:projectId` — `ProjectWorkspacePage`: Full project workspace (Overview & Pitch, Kanban Tasks, Milestones, Storage File Vault, Team & Granular Permissions & Discussions, Submissions & Evaluations).
- `/tasks` — `TaskBoardPage`: Cross-project Kanban task board with project, priority, and text filters.
- `/teams` — `TeamsPage`: Team creation, skill-based discovery, AI Team Matcher, collaboration invites/requests.
- `/teacher` — `TeacherWorkspacePage`: Proposal approval queue, mentoring session scheduler, rubric grading console.
- `/faculty` — `FacultyManagementPage`: Multi-tenant institutions, academic departments, membership approvals, teacher approvals, announcements.
- `/investor` — `InvestorPortalPage`: Approved deal flow discovery, watchlist bookmarking, pitch request modal.
- `/admin` — `AdminControlPage`: Platform role governance, institution verification, moderation reports, announcements, immutable audit trail.
- `/ai` — `AIStudioPage`: 6-mode Gemini AI Studio (Blueprint Generator, System Architect, Pitch Assistant, Team Matcher, Mentor Chat, Preliminary Evaluator).
- `/messages` — `MessagesPage`: Real-time Firestore 1:1 & project messaging + meeting scheduling panel.
- `/notifications` — `NotificationsPage`: Live notification inbox.
- `/profile` — `ProfilePage`: Public skills & external links + multi-institution membership switcher/manager + private email lookup.
- `/portfolio` — `PortfolioPage`: Public/completed project showcase with verified evaluation badges.
- `/settings` — `SettingsPage`: Dark/light theme toggle, role upgrade requests, password reset.
