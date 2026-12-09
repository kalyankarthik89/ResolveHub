# ResolveHub — IT Service Desk & Incident Management System

**ResolveHub** is an enterprise-style full-stack IT Service Desk & Incident Management application built with React 19, Vite 6, Node.js 24, Express 5, and SQLite. It models ITIL-aligned incident workflows, SLA tracking, immutable audit trails, server-side session authentication, role-based access control (RBAC), and SQL-driven operational analytics.

> **Portfolio Prototype Notice**: ResolveHub is an independently developed **AI-assisted portfolio prototype** using synthetic demonstration data. It was not built for, endorsed by, or deployed for a real enterprise customer. AI coding assistance (Google Antigravity) supported architecture, implementation, QA testing, and documentation review, with all code verified through automated tests, builds, and browser checks.

---

## Problem Statement

Enterprise IT support teams need a unified system of record to triage network, VPN, hardware, software, access, and security incidents, enforce SLA deadlines, isolate internal troubleshooting notes from end users, and compute operational KPIs directly from live database records.

---

## Key Engineering Features

- **Incident Lifecycle & Workflow State Machine**: Create, search, filter, sort, paginate, assign, update, and soft-archive incidents with validated status transitions (`open`, `in_progress`, `resolved`, `closed`) and automatic UTC SLA due-date calculation.
- **Comments & Immutable Audit History**: Public ticket replies, agent/admin-only internal work notes, and transactional per-field audit logging (`created`, `assigned`, `unassigned`, `status_changed`, `priority_changed`, `updated`, `commented`, `archived`).
- **Persistent Server-Side Session Auth**: `scrypt` salted password hashing, `HMAC-SHA256` session digests persisted in SQLite, `HttpOnly` + `SameSite=Lax` cookies, login rate limiting (`429`), session rotation on login/password change, and `Origin` + `X-CSRF-Token` validation.
- **Role-Based Access Control (RBAC)**: Backend-enforced permissions across **Administrator**, **Support Agent**, and **Requester** roles, including record-ownership scoping, cross-user IDOR rejection, internal-note redaction, identity-spoofing rejection, and last-active-admin protection.
- **Database-Driven Dashboard & Analytics**: Parameterized SQLite aggregations (`GET /api/dashboard/summary`, `/api/analytics/*`) powering Recharts v3 visualizations across `7d`, `30d`, `90d`, and `all` windows.
- **Responsive & Accessible Interface**: Desktop tables, `390px` mobile card layouts, slide-over detail drawer, keyboard focus trapping/restoration (`useDialogAccessibility`), reduced-motion media support, and screen-reader chart summaries.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, React Router 7, Recharts 3, Lucide React, CSS Design Tokens |
| **Backend** | Node.js 24, Express 5, `better-sqlite3`, Helmet, CORS, `dotenv`, `node:crypto` (`scrypt`) |
| **Database** | SQLite (WAL mode, `PRAGMA foreign_keys = ON`, transactional writes) |
| **Testing & CI** | Vitest 4, React Testing Library, Supertest, `jsdom`, GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) |

---

## Screenshots

### Desktop (`1440x900`)
| Operational Dashboard | Operational Analytics |
|---|---|
| ![ResolveHub Dashboard](docs/screenshots/dashboard-desktop.png) | ![ResolveHub Analytics](docs/screenshots/analytics-desktop.png) |

| Incident Queue | Incident Detail Drawer |
|---|---|
| ![ResolveHub Incidents](docs/screenshots/incidents-desktop.png) | ![ResolveHub Incident Detail](docs/screenshots/incident-detail.png) |

| Team & Role Management | Sign-In |
|---|---|
| ![ResolveHub Team Management](docs/screenshots/team-management.png) | ![ResolveHub Login](docs/screenshots/login.png) |

### Mobile (`390x844`)
| Mobile Dashboard | Mobile Incidents |
|---|---|
| ![ResolveHub Mobile Dashboard](docs/screenshots/mobile-dashboard.png) | ![ResolveHub Mobile Incidents](docs/screenshots/mobile-incidents.png) |

---

## Quick-Start Instructions

### Prerequisites
- Node.js `v24+` and `npm v11+`

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Local Environment Variables
Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` (gitignored) and set local values:

```bash
cp backend/.env.example backend/.env
```

| Variable | Description | Example / Default |
|---|---|---|
| `NODE_ENV` | Runtime mode (`development`, `test`, `production`) | `development` |
| `PORT` | Backend HTTP port | `3001` |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `DB_PATH` | SQLite database file path (relative to `backend/`) | `./data/resolvehub.db` |
| `SESSION_SECRET` | **Required in production** (32+ chars); signs session digests | `<generate-with-openssl-rand-hex-32>` |
| `SESSION_TTL_HOURS` | Session lifetime in hours | `8` |
| `COOKIE_SECURE` | Set `Secure` cookie flag (`true` under HTTPS/production) | `false` |
| `TRUST_PROXY` | Enable Express `trust proxy` behind Nginx/Caddy | `false` |
| `ENABLE_DEMO_SEED` | Enable local demo data seeding (ignored in `production`) | `true` |
| `DEMO_SEED_PASSWORD` | Local-only password hashed for seeded demo accounts (quote if containing `#`) | `"<local-dev-password>"` |

### 3. Initialize & Seed Synthetic Database
```bash
npm --prefix backend run seed
```
This creates `backend/data/resolvehub.db`, applies `schema.sql`, enables WAL mode and foreign keys, and idempotently seeds 8 demonstration users (`is_demo = 1`) and 30 synthetic incidents (`INC-1001`–`INC-1030`) without overwriting existing passwords or user-created tickets. See [`DEVELOPMENT_DEMO_ACCOUNTS.md`](DEVELOPMENT_DEMO_ACCOUNTS.md) for demo account emails.

### 4. Start Local Development Servers
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:3001/api` (proxied through `/api` on `localhost:5173`)

---

## Architecture Overview

```mermaid
flowchart LR
  Browser["React SPA (Vite / Recharts)"] -- "Same-Origin Cookies + X-CSRF-Token (/api)" --> API["Express 5 REST API"]
  API --> Security["Helmet + CORS + Session Auth + CSRF + Rate Limit"]
  Security --> Controllers["Controllers & Validators"]
  Controllers --> Services["Business Rules & RBAC Services"]
  Services --> Repos["Parameterized SQL Repositories"]
  Repos --> SQLite[("SQLite Database (WAL + FK ON)")]
```

### Database Entity Relationships (5 Tables)

```mermaid
erDiagram
  USERS ||--o{ INCIDENTS : "requests (requester_id)"
  USERS ||--o{ INCIDENTS : "assigned (assignee_id)"
  USERS ||--o{ INCIDENT_COMMENTS : "authors"
  USERS ||--o{ INCIDENT_AUDIT_LOGS : "performs"
  USERS ||--o{ SESSIONS : "owns"
  INCIDENTS ||--o{ INCIDENT_COMMENTS : "has"
  INCIDENTS ||--o{ INCIDENT_AUDIT_LOGS : "records"

  USERS {
    int id PK
    string full_name
    string email UK
    string password_hash
    string role
    string department
    string job_title
    int is_active
    int is_demo
  }
  INCIDENTS {
    int id PK
    string ticket_number UK
    string title
    string category
    string priority
    string status
    int requester_id FK
    int assignee_id FK
    string sla_due_at
    string resolved_at
    string closed_at
    string archived_at
  }
  SESSIONS {
    int id PK
    string token_hash UK
    int user_id FK
    string csrf_token
    string expires_at
    string revoked_at
  }
```

### User Roles & Permission Matrix

| Capability | Administrator (`admin`) | Support Agent (`agent`) | Requester (`requester`) |
|---|---|---|---|
| Dashboard Scope | System-wide (`scope: system`) | Operational (`scope: operational`) | Personal tickets only (`scope: personal`) |
| Analytics (`/analytics`, `/api/analytics/*`) | Full access | Operational access (minimal team fields) | Forbidden (`403`) |
| View Incidents | All active incidents | All active incidents | Own incidents only (`requester_id = user.id`) |
| Create Incident | Yes (can assign) | Yes (can assign) | Yes for self only (`assigneeId` -> `403`) |
| Update Incident / Workflow | Any active incident | Assigned to self, or claiming unassigned | Forbidden (`403`) |
| Archive Incident (`DELETE`) | Yes (soft archive) | Forbidden (`403`) | Forbidden (`403`) |
| Internal Work Notes | Read & Post | Read & Post | Hidden from responses & forbidden (`403`) |
| Team Directory & User Admin | Full directory, create, role/status updates | Minimal assignable directory (no emails) | Forbidden (`403`) |

### REST API Overview (21 Endpoints)

- **Health (1)**: `GET /api/health`
- **Authentication (4)**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`
- **Incidents (8)**: `GET /api/incidents`, `POST /api/incidents`, `GET /api/incidents/:id`, `PATCH /api/incidents/:id`, `DELETE /api/incidents/:id`, `GET /api/incidents/:id/comments`, `POST /api/incidents/:id/comments`, `GET /api/incidents/:id/audit-logs`
- **Users (3)**: `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id`
- **Dashboard & Analytics (5)**: `GET /api/dashboard/summary`, `GET /api/analytics/trends`, `GET /api/analytics/distribution`, `GET /api/analytics/sla`, `GET /api/analytics/team-workload`

Full contracts, migration notes, and project planning are documented in [`ARCHITECTURE.md`](ARCHITECTURE.md), [`QA_REPORT.md`](QA_REPORT.md), [`ROADMAP.md`](ROADMAP.md), and [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md).

---

## Automated Testing Summary

```bash
NODE_ENV=test ENABLE_DEMO_SEED=false npm test  # Run backend (Supertest) + frontend (RTL) tests
npm run test:backend                           # Run backend tests only
npm run test:frontend                          # Run frontend tests only
npm run build                                  # Build production frontend bundle to frontend/dist/
```

No private local `.env` secrets are required to run automated tests:
- **Backend (`vitest v4.1.12`)**: `4` test files, **`28/28` tests passed** (`health.test.js`, `incidents.test.js`, `auth.test.js`, `analytics.test.js`) using isolated in-memory and temporary-directory SQLite databases.
- **Frontend (`vitest v4.1.12` + `@testing-library/react`)**: `3` test files, **`11/11` tests passed** (`App.test.jsx`, `IncidentsPage.test.jsx`, `DashboardAndAnalytics.test.jsx`) with mocked `fetch`.
- **Production Build (`vite build`)**: Built `2286` modules into `frontend/dist/` cleanly.

---

## Security Design Decisions

- **No Client Token Storage**: Session identifiers live strictly in `HttpOnly`, `SameSite=Lax` cookies; CSRF tokens live strictly in React module memory.
- **Hashed Session & Password Storage**: Passwords use `crypto.scrypt` with unique random salts; SQLite `sessions` stores `HMAC-SHA256` digests of opaque tokens rather than raw tokens.
- **Timing-Attack Mitigation**: Invalid emails execute a dummy `scrypt` verification before returning a generic `401 Invalid email or password.` response.
- **SQL Injection & Sort Allowlisting**: All queries use `?` placeholders; `ORDER BY` expressions map strictly through `SORT_COLUMN_MAP`.
- **Session Invalidation on Privilege Change**: Changing a user's role, deactivating an account, or changing password revokes affected sessions in SQLite immediately.

---

## Analytics Metric Definitions

All metrics exclude archived rows (`archived_at IS NULL`) and compute timestamps in **UTC**:
- **Date Range Filtering (`7d`, `30d`, `90d`, `all`)**: Filters KPI totals, distributions, SLA summaries, and team workload by `created_at >= startAt`. On `Incident Trends`, the `Created` series groups by `created_at` and the `Resolved` series groups by `COALESCE(resolved_at, closed_at)` for `resolved`/`closed` tickets.
- **Overdue Unresolved vs. Resolved Late**: Unresolved tickets (`open`/`in_progress`) past `sla_due_at` count toward `overdueUnresolvedCount`; completed tickets (`resolved`/`closed`) with `COALESCE(resolved_at, closed_at) > sla_due_at` count toward `resolvedLateCount`.
- **Average Resolution Time & SLA Compliance**: Computed strictly on `resolved`/`closed` tickets (excluding unresolved tickets), returning `null` (`N/A` in UI) when the denominator is `0`.

---

## Project Folder Structure

```text
ResolveHub/
├── .github/workflows/ci.yml
├── ARCHITECTURE.md
├── DEVELOPMENT_DEMO_ACCOUNTS.md
├── QA_REPORT.md
├── ROADMAP.md
├── docs/screenshots/
├── backend/
│   ├── .env.example
│   ├── src/
│   │   ├── config/env.js
│   │   ├── constants/incident.constants.js
│   │   ├── controllers/
│   │   ├── db/{index.js,schema.sql,seed.js}
│   │   ├── errors/AppError.js
│   │   ├── middleware/{auth.js,csrf.js,errorHandler.js,notFound.js,rateLimit.js}
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── security/{cookies.js,crypto.js}
│   │   ├── services/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
└── frontend/
    ├── vite.config.js
    ├── src/
    │   ├── components/{analytics,auth,incidents,layout,ui}/
    │   ├── constants/incidentOptions.js
    │   ├── context/AuthContext.jsx
    │   ├── hooks/{useAbortableQuery.js,useDialogAccessibility.js}
    │   ├── pages/
    │   ├── services/apiClient.js
    │   └── styles/{tokens.css,global.css,dashboard.css}
    └── tests/
```

---

## Known Limitations & Deployment Considerations

- **Single-Instance Architecture**: SQLite and the in-memory login rate limiter are suited to single-instance deployment. Multi-instance horizontal scaling would require migrating to PostgreSQL and a shared rate-limit/session store (e.g., Redis).
- **Recommended Single-Instance Deployment**: Build the frontend (`npm run build`), run `NODE_ENV=production` behind an HTTPS reverse proxy (Caddy or Nginx) with `TRUST_PROXY=true`, `COOKIE_SECURE=true`, a 32+ character `SESSION_SECRET`, `ENABLE_DEMO_SEED=false`, and a persistent volume for `DB_PATH`. Express automatically serves `frontend/dist/` when `NODE_ENV=production`.

---

## Future Improvements

- Multi-factor authentication (MFA) and password-reset workflows.
- Email/webhook notifications on SLA breach warnings and ticket assignments.
- CSV/PDF operational report exports and custom date-picker UI controls.
- Full WCAG AA screen-reader and keyboard audit by a dedicated accessibility specialist.
