# ResolveHub — Engineering Roadmap

This roadmap tracks the phased delivery of **ResolveHub — IT Service Desk & Incident Management System**. Each phase produces a working, verifiable increment.

---

## Phase 1: Foundation, Architecture & Application Shell (Completed)
- [x] Inspect local Node.js, npm, and Git environment
- [x] Initialize Git repository with `.gitignore`
- [x] Scaffold modular `frontend/` and `backend/` workspaces
- [x] Install core dependencies and test tooling
- [x] Define relational SQLite schema, system architecture, and REST API contracts (`ARCHITECTURE.md`)
- [x] Implement Express server with `GET /api/health` and centralized error handling
- [x] Implement React application shell (responsive sidebar, top header, client-side routing, design tokens)
- [x] Configure Vite `/api` proxy and root-level npm scripts
- [x] Verify startup, proxy connectivity, and baseline health checks

---

## Phase 2: Database Layer, REST APIs & Functional Incident Management (Completed)
- [x] Initialize SQLite database connection (`better-sqlite3`) with WAL mode and foreign key enforcement
- [x] Implement safe, repeatable schema initialization executing `backend/src/db/schema.sql`
- [x] Create deterministic, idempotent demo seed script (`backend/src/db/seed.js`) with 8 demo users and 30 realistic IT incidents flagged `is_demo = 1`
- [x] Implement Repositories, Validators, Services, Controllers, and Routes for Incidents, Comments, Audit Logs, and Users
- [x] Implement workflow transition rules, lifecycle timestamps, transactional writes, and soft-archive data-retention policy
- [x] Implement query filtering, debounced search, allowlisted SQL sorting, and pagination
- [x] Replace placeholder `IncidentsPage` with full CRUD UI, detail drawer, comments, activity timeline, and archive confirmation
- [x] Write Supertest integration tests (isolated in-memory & temp-file DBs) and React Testing Library UI tests
- [x] Verify build, automated tests, live CRUD requests, and persistence across restarts

---

## Phase 3: Authentication, RBAC & Application Security (Completed)
- [x] Implement `scrypt` password hashing (`timingSafeEqual`) and persistent SQLite `sessions` store (`HMAC-SHA256` token digests)
- [x] Implement `HttpOnly` `SameSite=Lax` cookies, session regeneration on login/password-change, expiration, and logout invalidation
- [x] Implement `Origin` + session-bound `X-CSRF-Token` validation and login rate limiting (`429`)
- [x] Implement `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/change-password`
- [x] Enforce backend RBAC, requester ownership/IDOR checks, internal-note isolation, and identity-spoofing rejection (`403`)
- [x] Implement Admin user management (`GET/POST/PATCH /api/users`) with last-active-admin protection and session revocation on privilege change
- [x] Build `LoginPage`, `AuthContext`, `ProtectedRoute`, `UnauthorizedPage`, `TeamPage`, header profile menu, and role-aware `IncidentsPage`
- [x] Document local demo account setup (`DEVELOPMENT_DEMO_ACCOUNTS.md`) and expand security integration & UI tests

---

## Phase 4: Enterprise Dashboard, Real-Time SQLite Analytics & UI/UX Polish (Completed)
- [x] Implement SQLite aggregation endpoints: `/api/dashboard/summary`, `/api/analytics/trends`, `/api/analytics/distribution`, `/api/analytics/sla`, `/api/analytics/team-workload`
- [x] Enforce role-based analytics scoping (`admin` system-wide, `agent` operational, `requester` personal summary only + `403` on `/api/analytics/*`)
- [x] Upgrade `recharts` to `v3.11.3` and `vitest` to `v4.1.12` (remediating devDependency advisories)
- [x] Build operational `DashboardPage` with clickable filtered KPI links, Recharts trend & priority charts, category breakdown, critical/overdue queue, and recent activity
- [x] Build `AnalyticsPage` with `7d` / `30d` / `90d` / `all` date filters, created-vs-resolved trends, priority/category/status distributions, SLA performance, and team workload
- [x] Refine `IncidentsPage` table column sizing, compact filter bar, mobile responsive cards, SLA countdown badges, and URL query-param filter deep links
- [x] Restore & expand frontend RTL tests (`DashboardPage`, `AnalyticsPage`, `IncidentsPage`) and backend analytics integration tests

---

## Phase 5: Final QA, Engineering Quality & Release Preparation (Completed)
- [x] Run regression audit across auth, RBAC, IDOR, workflow transitions, SQLite persistence, and analytics boundaries
- [x] Add `useDialogAccessibility` (focus trapping, `Escape` dismissal, focus restoration), `prefers-reduced-motion`, and `.sr-only` chart summaries
- [x] Audit Git history and workspace for secret hygiene and add production static serving + `TRUST_PROXY` support
- [x] Add GitHub Actions CI workflow (`.github/workflows/ci.yml`) and verify CI commands locally
- [x] Capture 8 desktop and mobile portfolio screenshots in `docs/screenshots/`
- [x] Finalize `README.md`, `QA_REPORT.md`, `ARCHITECTURE.md`, and `ROADMAP.md`

---

## Microsoft 365 Collaboration Support Lab — Phase 1: Knowledge Base & Support Fundamentals (Completed)
- [x] Verify baseline tests (39/39), production build, and local database seeding on `feature/m365-support-lab`
- [x] Research and verify official Microsoft Learn and Microsoft Support troubleshooting URLs
- [x] Add backward-compatible SQLite `kb_articles` schema (`backend/src/db/schema.sql`) and idempotent `seedKnowledgeBase` upsert (`backend/src/db/seed.js`)
- [x] Author 16 original Microsoft 365 troubleshooting runbooks (`KB-M365-001` through `KB-M365-016`) across Teams, SharePoint, Outlook, OneDrive, and Microsoft 365 / Entra ID
- [x] Implement authenticated read-only endpoints `GET /api/kb/articles` and `GET /api/kb/articles/:id` with search, platform/support-level filters, pagination, facets, and requester internal-procedure redaction
- [x] Build Knowledge Base sidebar navigation and responsive React UI (`/knowledge-base` and `/knowledge-base/:articleId`) with interactive diagnostic checklists
- [x] Create beginner-friendly `docs/M365_FUNDAMENTALS.md` and hands-on `docs/M365_PRACTICE_CHECKLIST.md`
- [x] Expand backend and frontend automated test suites and capture desktop/mobile Knowledge Base screenshots in `docs/screenshots/`
- [x] Update `ARCHITECTURE.md`, `ROADMAP.md`, and publish `M365_PHASE1_REPORT.md`

---

## Microsoft 365 Collaboration Support Lab — Phase 2 (Planned / Not Yet Implemented)
- [ ] Guided interactive incident triage workflows linking Knowledge Base runbooks directly to ResolveHub incident creation/resolution
- [ ] Simulated Microsoft 365 collaboration ticket scenarios and diagnostic intake templates
- [ ] Runbook effectiveness metrics and escalation-readiness checklists inside the Incident Detail Drawer
