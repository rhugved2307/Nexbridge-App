# ProjectSphere — Backend Service Plan

## 1. Express Gateway & Security Middleware (`server.ts`)

1. **`requireAuth` Middleware**
   - Extracts `Authorization: Bearer <Firebase_ID_Token>`.
   - Cryptographically verifies RS256 signature against Google's `securetoken@system.gserviceaccount.com` x509 certificates, checking `exp`, `iat`, `aud`, `iss`, and `sub`.
2. **`verifyAppCheckIfPresent` Middleware**
   - Inspects `X-Firebase-AppCheck` header for token presence and surfaces verification telemetry cleanly without leaking secrets.
3. **`aiRateLimiter` Middleware**
   - Sliding-window limiter keyed by verified `uid` (max 20 requests / 60s) returning HTTP `429` on burst abuse.
4. **Zod Payload Validation & Error Formatting**
   - Every endpoint parses request JSON via strict Zod schemas and converts upstream Gemini/validation failures into structured HTTP JSON responses.

## 2. Backend API Endpoints

- `GET /api/health` — Service readiness and Gemini configuration check (boolean only, never leaks key).
- `POST /api/contact` — Institutional and investor onboarding inquiry handler with reference ID generation.
- `POST /api/projects/validate-policy` — Server-side validator for project visibility (`private`, `institution`, `public`, `selected_investors`), tenant ID consistency, and sharing lists.
- `POST /api/ai/project-generator` — Gemini structured JSON blueprint generator (`gemini-4-hydrogen`).
- `POST /api/ai/project-architect` — Gemini system architecture advisor (frontend, backend, Firestore/DB, auth, deployment pipeline).
- `POST /api/ai/pitch-assistant` — Gemini investor pitch deck & business model generator.
- `POST /api/ai/team-match` — Skill-based collaborator ranking over registered user profiles.
- `POST /api/ai/mentor` — Contextual project mentor chat with conversation history.
- `POST /api/ai/evaluate` — Advisory pre-submission technical reviewer (never creates official grades).

## 3. Modular Client/Domain Services (`src/services/`)

- `authorizationService.ts` — Centralized RBAC + ABAC resolver (`getEffectivePermissions`, `canPerformProjectAction`, `canAccessRoute`).
- `firestoreService.ts` — Real-time subscriptions, batched multi-collection writes (`publicProjectIndex` sync, `memberships`, `collaborationRequests` idempotency, `evaluations`, `auditLogs`, cursor pagination).
- `aiService.ts` — Authenticated client wrapper forwarding Firebase ID tokens to `/api/ai/*`.
