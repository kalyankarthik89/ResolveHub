
<div align="center">


<h1 align="center">🛡️ ResolveHub</h1>

<h3 align="center">
IT Service Desk & Incident Management System
</h3>

<p align="center">
Full-Stack Engineering • Secure Workflows • Operational Analytics
</p>


### Full-Stack Engineering · Secure Workflows · Operational Analytics

![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-07405E?style=for-the-badge&logo=sqlite&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-Testing-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

[![CI](https://github.com/kalyankarthik89/ResolveHub/actions/workflows/ci.yml/badge.svg)](https://github.com/kalyankarthik89/ResolveHub/actions/workflows/ci.yml)
![Project Status](https://img.shields.io/badge/Status-Portfolio_Prototype-blue)
![Architecture](https://img.shields.io/badge/Architecture-Layered-6366F1)
![Platform](https://img.shields.io/badge/Platform-Web_Application-0EA5E9)

| REST API Endpoints | Documented Passing Tests | User Roles | Database Tables |
| :---: | :---: | :---: | :---: |
| **39** | **49** | **3** | **13** |

[Overview](#overview) •
[Features](#key-engineering-features) •
[Screenshots](#screenshots) •
[Quick Start](#quick-start-instructions) •
[Architecture](#architecture-overview) •
[Testing](#automated-testing-summary)

</div>

---

<div align="center">

<img width="100%" src="docs/screenshots/dashboard-desktop.png" alt="ResolveHub Operational Dashboard" />

*ResolveHub — Database-driven operational dashboard*

</div>

---

## Overview

**ResolveHub** is an enterprise-style full-stack IT Service Desk & Incident Management application built with React 19, Vite 6, Node.js 24, Express 5, and SQLite.

The application models ITIL-aligned incident workflows, service-level agreement (SLA) tracking, audit trails, server-side session authentication, role-based access control (RBAC), and SQL-driven operational analytics.

ResolveHub demonstrates how frontend interfaces, backend services, database persistence, security mechanisms, and automated testing can be integrated into a structured software engineering project.

> **Portfolio Project Notice:** ResolveHub is an AI-assisted software engineering portfolio prototype developed using synthetic demonstration data. Google Antigravity assisted with architecture, implementation, testing, and documentation. The project is not affiliated with, endorsed by, or deployed for a real enterprise customer. Automated test results and known limitations are documented in this repository.

---

## Microsoft 365 Collaboration Support Lab

The local demo includes 12 simulated incidents and 16 documentation-based runbooks for Teams, SharePoint, OneDrive, Outlook and Microsoft 365 identity support. All evidence, escalation handoffs and verification outcomes are local training records.

For an interview walkthrough, sign in as Devon Brooks or an administrator and search Incidents for **SIM-1001**. Compare the desktop sign-in loop with the working web client in **Triage**. Under **Runbooks & Checklist**, link **KB-M365-001**, start its checklist and record a finding. Use **Escalation** to document the simulated L2 handoff. Under **Resolution**, record the repeat sign-in check and user confirmation. The staff dashboard summarizes runbook usage, completed steps and escalated incidents for the selected date range.

Administrators manage the full queue. Agents troubleshoot assigned tickets and can claim unassigned work. Requesters can see their own tickets and requester-visible runbooks. Internal triage and diagnostic findings stay in staff views.

**Verified locally:** 35 backend and 14 frontend tests passed. QA checked all 12 scenario-to-runbook associations and exercised a simulated resolution on one ticket per platform. The browser walkthrough covered the Teams case, from triage and checklist persistence through escalation and resolution. These hands-on tasks exercised the React, Express and SQLite application. Microsoft 365 procedures are documentation-based and all tenant-side outcomes are simulated.

| Knowledge Base search | Incident triage |
| --- | --- |
| ![Teams runbook search results](docs/screenshots/m365-knowledge-base.jpg) | ![Structured triage for the simulated Teams incident](docs/screenshots/m365-triage.jpg) |
| Persistent diagnostic checklist | Recorded L2 handoff |
| ![Saved checklist finding](docs/screenshots/m365-checklist.jpg) | ![Simulated escalation handoff](docs/screenshots/m365-escalation.jpg) |

![Local support dashboard after linking a runbook, completing a step and recording a handoff](docs/screenshots/m365-analytics.jpg)

[Interview guide](docs/M365_INTERVIEW_GUIDE.md) · [Release QA and limitations](M365_RELEASE_REPORT.md) · [Phase 2 recovery](M365_PHASE2_REPORT.md)

## Problem Statement

Enterprise IT support teams require a unified system to manage and track technical incidents across departments.

Without a centralized incident management platform, organizations may experience:

- Delayed responses to technical issues.
- Limited visibility into incident ownership and resolution status.
- Missed service-level agreement deadlines.
- Difficulty tracking incident history and accountability.
- Inconsistent access permissions.
- Limited operational reporting and performance analysis.

ResolveHub addresses these challenges through a centralized service desk application that supports incident creation, assignment, prioritization, resolution tracking, role-based permissions, and operational analytics.

The system models common IT support incidents, including network, VPN, hardware, software, access, and security issues.

---

## Key Engineering Features

### Incident Management

- Create, search, filter, sort, and paginate incidents.
- Assign and unassign incidents to support personnel.
- Update incident details and priority levels.
- Validate incident status transitions.
- Track incident resolution and closure.
- Soft-archive incidents while preserving historical records.
- Automatically calculate SLA deadlines using UTC timestamps.

### Authentication and Session Management

- Server-side session authentication.
- Salted password hashing using `scrypt`.
- HMAC-SHA256 session token digests persisted in SQLite.
- `HttpOnly` and `SameSite=Lax` cookies.
- Login rate limiting with HTTP `429` responses.
- Session rotation on login and password changes.
- Session invalidation following relevant account changes.
- Origin validation and CSRF protection.

### Role-Based Access Control

Backend-enforced permissions across three user roles:

- Administrator
- Support Agent
- Requester

Security controls include record-ownership scoping, cross-user IDOR rejection, internal-note redaction, identity-spoofing rejection, and last-active-admin protection.

### Comments and Audit History

- Public incident replies.
- Agent and administrator-only internal work notes.
- Transactional per-field audit logging.
- Historical records for incident creation, assignment, status changes, priority updates, comments, and archival.

### SLA Tracking and Operational Analytics

- Automatic SLA deadline calculation.
- Identification of overdue unresolved incidents.
- Tracking of incidents resolved after their SLA deadlines.
- Average resolution time calculations.
- SLA compliance reporting.
- Incident trends and distribution visualizations.
- Team workload analytics.
- Database-driven dashboard metrics.
- Date-range filtering across `7d`, `30d`, `90d`, and `all` windows.

### Responsive and Accessible Interface

- Responsive desktop and mobile layouts.
- Searchable and filterable incident tables.
- Mobile-friendly incident cards.
- Slide-over incident detail drawer.
- Keyboard focus trapping and restoration.
- Reduced-motion media support.
- Screen-reader chart summaries.

---

## Technology Stack

<div align="center">

<img src="https://skillicons.dev/icons?i=react,vite,js,nodejs,express,sqlite,css,git,github,githubactions,vscode" alt="ResolveHub Technology Stack" />

</div>

| Layer | Technologies |
| :--- | :--- |
| Frontend | React 19, Vite 6, React Router 7 |
| UI and Visualization | Recharts 3, Lucide React, CSS Design Tokens |
| Backend | Node.js 24, Express 5 |
| Database | SQLite, better-sqlite3 |
| Authentication | Server-side sessions, HttpOnly cookies |
| Security | Helmet, CORS, scrypt, HMAC-SHA256, CSRF validation |
| Backend Testing | Vitest, Supertest |
| Frontend Testing | Vitest, React Testing Library, jsdom |
| Version Control | Git, GitHub |
| Continuous Integration | GitHub Actions |
| Configuration | dotenv, environment variables |

---

## Screenshots

### Desktop Experience

#### Operational Dashboard and Analytics

| Operational Dashboard | Operational Analytics |
| :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard-desktop.png) | ![Analytics](docs/screenshots/analytics-desktop.png) |

#### Incident Management

| Incident Queue | Incident Detail Drawer |
| :---: | :---: |
| ![Incidents](docs/screenshots/incidents-desktop.png) | ![Incident Details](docs/screenshots/incident-detail.png) |

#### Administration and Authentication

| Team and Role Management | Sign-In |
| :---: | :---: |
| ![Team Management](docs/screenshots/team-management.png) | ![Login](docs/screenshots/login.png) |

### Mobile Experience

<div align="center">

<table>
<tr>
<td align="center">
<strong>Mobile Dashboard</strong>
<br />
<img width="280" src="docs/screenshots/mobile-dashboard.png" alt="Mobile Dashboard" />
</td>
<td align="center">
<strong>Mobile Incidents</strong>
<br />
<img width="280" src="docs/screenshots/mobile-incidents.png" alt="Mobile Incidents" />
</td>
</tr>
</table>

</div>

---

## Quick-Start Instructions

### Prerequisites

Make sure the following tools are installed:

- Node.js v24 or later
- npm v11 or later
- Git

Check your installed versions:

```bash
node --version
npm --version
git --version
```

### 1. Clone the Repository

```bash
git clone https://github.com/kalyankarthik89/ResolveHub.git
cd ResolveHub
```

### 2. Install Dependencies

```bash
npm ci
npm --prefix backend ci
npm --prefix frontend ci
```

This installs the project dependencies required by the frontend and backend.

### 3. Configure Environment Variables

Copy the example environment configuration:

```bash
cp backend/.env.example backend/.env
```

Configure the local environment using the following variables:

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | Backend HTTP port | `3001` |
| `CORS_ORIGIN` | Allowed frontend origins, comma-separated | `http://localhost:5173` |
| `DB_PATH` | SQLite database file path relative to backend | `./data/resolvehub.db` |
| `SESSION_SECRET` | Secret used for session digests; required in production, minimum 32 characters | Generate a secure value |
| `SESSION_TTL_HOURS` | Session lifetime | `8` |
| `COOKIE_SECURE` | Enables Secure cookie flag under HTTPS | `false` for local HTTP |
| `TRUST_PROXY` | Enables Express proxy trust | `false` for local development |
| `ENABLE_DEMO_SEED` | Enables local demonstration data; ignored in production | `true` |
| `DEMO_SEED_PASSWORD` | Locally configured demo account password | Choose a local development password |

Generate a secure session secret if required:

```bash
openssl rand -hex 32
```

Set the generated value in your local environment file.

> Never commit `.env` files, production credentials, passwords, session secrets, or private database files to a public repository.

### 4. Initialize and Seed the Database

```bash
npm --prefix backend run seed
```

The seed process:

- Creates the local SQLite database.
- Applies the database schema.
- Enables Write-Ahead Logging (WAL).
- Enables foreign-key constraints.
- Creates eight demonstration users.
- Creates 30 service-desk demo incidents and 12 simulated M365 incidents (SIM-1001 through SIM-1012).
- Preserves existing passwords and user-created tickets when rerun.

The demonstration incidents use ticket numbers `INC-1001` through `INC-1030`.

Demo account information is documented in:

[DEVELOPMENT_DEMO_ACCOUNTS.md](DEVELOPMENT_DEMO_ACCOUNTS.md)

### 5. Start the Development Servers

```bash
npm run dev
```

| Service | Local URL |
| :--- | :--- |
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3001/api |

The Vite development server proxies `/api` requests to the Express backend.

Open the frontend URL in your browser and sign in using a locally seeded demonstration account.

---

## Architecture Overview

ResolveHub follows a layered architecture that separates interface rendering, request handling, business logic, and database access.

```mermaid
flowchart TD
    U["User / Web Browser"]
    F["React SPA"]
    A["Express REST API"]
    M["Security Middleware"]
    C["Controllers and Validators"]
    S["Business Logic and RBAC Services"]
    R["SQL Repository Layer"]
    D[("SQLite Database")]

    U <--> F
    F <-->|HTTP Requests and JSON Responses| A
    A --> M
    M --> C
    C --> S
    S --> R
    R <--> D
```

### Architecture Layers

| Layer | Responsibility |
| :--- | :--- |
| Presentation Layer | React components, forms, dashboards, and user interactions |
| API Layer | HTTP routes and REST request handling |
| Middleware Layer | Authentication, CSRF validation, security headers, rate limiting, and request processing |
| Controller Layer | Coordinates request handling and service calls |
| Validation Layer | Validates incoming request data |
| Service Layer | Implements business rules, incident workflows, and access permissions |
| Repository Layer | Executes parameterized SQL queries and database operations |
| Database Layer | Persists users, incidents, comments, audit records, and sessions |

### Request Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant React as React Frontend
    participant API as Express API
    participant Auth as Security Middleware
    participant Service as Incident Service
    participant DB as SQLite Database

    User->>React: Submit new incident
    React->>API: POST /api/incidents
    API->>Auth: Validate session and CSRF
    Auth-->>API: Authenticated request
    API->>Service: Validate and process incident
    Service->>DB: Save incident and audit record
    DB-->>Service: Database result
    Service-->>API: Incident response
    API-->>React: JSON response
    React-->>User: Updated incident interface
```

The sequence illustrates a successful incident creation request. Invalid input, missing authentication, and unauthorized actions are handled through the application's validation and security layers.

For detailed architecture documentation, see:

[ARCHITECTURE.md](ARCHITECTURE.md)

---

## Engineering Design Decisions

| Design Decision | Rationale |
| :--- | :--- |
| React | Component-based development of interactive and reusable user interfaces |
| Vite | Frontend development tooling and production bundling |
| Express | REST API routing and middleware-based request processing |
| SQLite | Lightweight relational persistence suitable for a single-instance portfolio application |
| Layered Architecture | Separation of business logic, request handling, and database access |
| Server-Side Sessions | Centralized session management and revocation |
| Role-Based Access Control | Different access permissions for administrators, agents, and requesters |
| scrypt Password Hashing | Password storage using salted, memory-hard hashing |
| HMAC-SHA256 Session Digests | Avoid storing raw session tokens in the database |
| Parameterized SQL Queries | Reduces SQL injection risk by separating query structure from input values |
| Soft Archival | Preserves historical incident records while removing them from active workflows |
| Transactional Writes | Maintains consistency between related database operations |
| Write-Ahead Logging | Supports SQLite database concurrency and recovery behavior |
| Vitest and Supertest | Automated application and API testing |
| GitHub Actions | Repeatable automated integration checks |

---

## Database Design

The schema has 13 tables. The five service-desk tables below are joined by the runbook catalog, incident links, triage, diagnostic sessions and steps, escalation handoffs, resolutions and scenario catalog.

| Table | Purpose |
| :--- | :--- |
| `users` | Account details, roles, authentication information, and account status |
| `incidents` | Incident information, ownership, status, and SLA deadlines |
| `incident_comments` | Public replies and internal work notes |
| `incident_audit_logs` | Historical incident activity and field changes |
| `sessions` | Server-side authentication session information |

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ INCIDENTS : requests
    USERS ||--o{ INCIDENTS : assigned
    USERS ||--o{ INCIDENT_COMMENTS : authors
    USERS ||--o{ INCIDENT_AUDIT_LOGS : performs
    USERS ||--o{ SESSIONS : owns
    INCIDENTS ||--o{ INCIDENT_COMMENTS : has
    INCIDENTS ||--o{ INCIDENT_AUDIT_LOGS : records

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

The diagram summarizes documented entities and selected fields. Refer to the database schema for complete column definitions and constraints.

### Database Reliability

- SQLite Write-Ahead Logging (WAL).
- Foreign-key constraints using `PRAGMA foreign_keys = ON`.
- Parameterized SQL statements.
- Transactional database operations.
- Persistent database storage.
- Non-destructive demo data seeding.

---

## Incident Lifecycle

The application manages incidents using four workflow states.

```mermaid
flowchart LR
    A["Open"] --> B["In Progress"]
    B --> C["Resolved"]
    C --> D["Closed"]
```

| Status | Description |
| :--- | :--- |
| Open | An incident has been reported and requires attention |
| In Progress | Support personnel are actively working on the incident |
| Resolved | The technical issue has been addressed |
| Closed | The incident lifecycle has been finalized |

The diagram represents the typical successful workflow. Actual permitted transitions are enforced by backend business rules.

The system records relevant changes through its audit history and calculates SLA deadlines automatically.

---

## User Roles and Permissions

ResolveHub implements backend-enforced role-based access control across three user roles.

### Administrator

- System-wide dashboard and analytics access.
- View and manage active incidents.
- Manage users and account roles.
- Assign and update incidents.
- Archive incidents.
- Access internal work notes and audit history.

### Support Agent

- Access operational dashboards and analytics.
- View active incidents.
- Create and assign incidents within authorized workflows.
- Update incidents assigned to themselves or claim unassigned incidents.
- Add internal work notes.
- Access a limited assignable team directory.

### Requester

- Create personal support incidents.
- View their own incidents.
- Access a personal dashboard.
- Participate in public ticket communication.
- Cannot access internal work notes or administrative functionality.

### Permission Matrix

| Capability | Administrator | Support Agent | Requester |
| :--- | :---: | :---: | :---: |
| Dashboard | System-wide | Operational | Personal |
| Analytics | Full | Operational | No |
| View Incidents | All active | All active | Own only |
| Create Incidents | Yes | Yes | Own only |
| Assign Incidents | Yes | Yes | No |
| Update Incident Workflow | Yes | Scoped | No |
| Archive Incidents | Yes | No | No |
| Internal Work Notes | Yes | Yes | No |
| Team Directory | Full | Limited | No |
| User Administration | Yes | No | No |

Permissions are enforced by the backend, not solely by hiding frontend interface elements.

---

## REST API Reference

ResolveHub exposes **39 method/path endpoints**. The tables below describe the original service-desk API. The lab adds article lookup and recommendations, incident troubleshooting records, a staff scenario catalog and support analytics.

### Health

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/api/health` | Application health check |

### Authentication

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/api/auth/login` | Authenticate user |
| POST | `/api/auth/logout` | End user session |
| GET | `/api/auth/me` | Retrieve authenticated user information |
| POST | `/api/auth/change-password` | Change account password |

### Incidents

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/api/incidents` | Retrieve accessible incidents |
| POST | `/api/incidents` | Create incident |
| GET | `/api/incidents/:id` | Retrieve incident details |
| PATCH | `/api/incidents/:id` | Update incident |
| DELETE | `/api/incidents/:id` | Soft-archive incident |
| GET | `/api/incidents/:id/comments` | Retrieve authorized comments |
| POST | `/api/incidents/:id/comments` | Add incident comment |
| GET | `/api/incidents/:id/audit-logs` | Retrieve authorized audit history |

### User Management

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/api/users` | Retrieve permitted user directory |
| POST | `/api/users` | Create user account |
| PATCH | `/api/users/:id` | Update user information, role, or account status |

### Dashboard and Analytics

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/api/dashboard/summary` | Dashboard summary metrics |
| GET | `/api/analytics/trends` | Incident trends |
| GET | `/api/analytics/distribution` | Incident distribution |
| GET | `/api/analytics/sla` | SLA performance metrics |
| GET | `/api/analytics/team-workload` | Team workload statistics |

Access to each endpoint depends on authentication, role permissions, record ownership, and applicable business rules.

Detailed API contracts are available in [ARCHITECTURE.md](ARCHITECTURE.md).

---

## Security Design Decisions

ResolveHub incorporates application-level security mechanisms across authentication, authorization, session management, and database access.

### Password Security

- Password hashing using Node.js `crypto.scrypt`.
- Unique random salts for password hashes.
- Generic invalid-credential responses.
- Dummy password verification for unknown email addresses to mitigate timing differences.

### Session Security

- Opaque session tokens.
- HMAC-SHA256 token digests stored in SQLite.
- HttpOnly and SameSite cookies.
- Configurable session expiration.
- Session rotation on authentication and password changes.
- Session revocation on password changes, role changes, and account deactivation.
- Secure cookie configuration for HTTPS deployments.

### Request Security

- Helmet security middleware.
- Configurable CORS origins.
- Origin validation.
- CSRF protection using `X-CSRF-Token`.
- Login rate limiting.
- Server-side request validation.

### Authorization

- Backend-enforced role-based permissions.
- Requester ownership restrictions.
- Protection against unauthorized cross-user resource access.
- Internal work-note redaction.
- Identity-spoofing rejection.
- Protection against deactivating or removing the last active administrator.

### Database Security

- Parameterized SQL queries.
- Allowlisted SQL sort columns using `SORT_COLUMN_MAP`.
- Foreign-key constraints.
- Transactional writes.
- Environment-based secret configuration.

> These controls demonstrate application security principles. ResolveHub is a portfolio prototype and has not been independently security-audited or certified for enterprise production use.

---

## Analytics Metric Definitions

Analytics are calculated from SQLite database records rather than hardcoded dashboard values.

All metrics exclude archived incidents using `archived_at IS NULL` and use UTC timestamps.

### Incident Trends

- Created incidents are grouped using `created_at`.
- Resolved incidents are grouped using `COALESCE(resolved_at, closed_at)` for resolved and closed tickets.

### Date Range Filtering

Supported analytics windows:

- Last 7 days
- Last 30 days
- Last 90 days
- All available records

KPI totals, distributions, SLA summaries, and team workload use the documented incident creation-date filter.

### Overdue Unresolved Incidents

Incidents that remain open or in progress after their SLA deadline.

### Resolved Late Incidents

Resolved or closed incidents whose completion timestamp exceeds the SLA deadline.

### Average Resolution Time

Calculated using completed incidents only.

Unresolved incidents are excluded from the calculation.

### SLA Compliance

Measures the proportion of completed incidents resolved within their SLA deadlines.

```text
SLA Compliance (%) =
(Completed Incidents Within SLA / Total Completed Incidents) × 100
```

When no completed incidents exist, the documented calculation returns `null`, displayed as `N/A` in the interface.

### Team Workload

Database-driven workload reporting for authorized operational users.

---

## Automated Testing Summary

| Test category | Files | Passing tests |
| :--- | ---: | ---: |
| Backend | 6 | 35 |
| Frontend | 4 | 14 |
| Total | 10 | 49 |

### Backend Testing

Backend testing uses Vitest and Supertest with isolated in-memory and temporary-directory SQLite databases.

Test files:

- `health.test.js`
- `incidents.test.js`
- `auth.test.js`
- `analytics.test.js`
- `kb.test.js`
- `m365Lab.test.js`

The test suites cover application health, incident management, authentication, and analytics behavior.

### Frontend Testing

Frontend testing uses Vitest, React Testing Library, jsdom, and mocked fetch requests.

Test files:

- `App.test.jsx`
- `IncidentsPage.test.jsx`
- `DashboardAndAnalytics.test.jsx`
- `KnowledgeBasePage.test.jsx`

### Run All Tests

```bash
NODE_ENV=test ENABLE_DEMO_SEED=false npm test
```

### Run Backend Tests

```bash
npm run test:backend
```

### Run Frontend Tests

```bash
npm run test:frontend
```

### Generate Production Build

```bash
npm run build
```

The documented Vite production build processed 2,286 modules and generated the frontend bundle in:

```text
frontend/dist/
```

Private local `.env` secrets are not required to run the documented automated tests.

For detailed verification results:

[QA_REPORT.md](QA_REPORT.md)

---

## Continuous Integration

ResolveHub includes a GitHub Actions continuous integration workflow.

[![CI Workflow](https://github.com/kalyankarthik89/ResolveHub/actions/workflows/ci.yml/badge.svg)](https://github.com/kalyankarthik89/ResolveHub/actions/workflows/ci.yml)

```mermaid
flowchart LR
    A["Code Changes"] --> B["GitHub Actions"]
    B --> C["Automated Checks"]
    C --> D["Workflow Result"]
```

View workflow configuration:

[.github/workflows/ci.yml](.github/workflows/ci.yml)

View workflow execution history:

[GitHub Actions](https://github.com/kalyankarthik89/ResolveHub/actions)

---

## Project Folder Structure

```text
ResolveHub/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── backend/
│   ├── .env.example
│   ├── src/
│   │   ├── config/
│   │   │   └── env.js
│   │   ├── constants/
│   │   │   └── incident.constants.js
│   │   ├── controllers/
│   │   ├── db/
│   │   │   ├── index.js
│   │   │   ├── schema.sql
│   │   │   └── seed.js
│   │   ├── errors/
│   │   │   └── AppError.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── csrf.js
│   │   │   ├── errorHandler.js
│   │   │   ├── notFound.js
│   │   │   └── rateLimit.js
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── security/
│   │   │   ├── cookies.js
│   │   │   └── crypto.js
│   │   ├── services/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── analytics/
│   │   │   ├── auth/
│   │   │   ├── incidents/
│   │   │   ├── layout/
│   │   │   └── ui/
│   │   ├── constants/
│   │   │   └── incidentOptions.js
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   ├── useAbortableQuery.js
│   │   │   └── useDialogAccessibility.js
│   │   ├── pages/
│   │   ├── services/
│   │   │   └── apiClient.js
│   │   └── styles/
│   │       ├── tokens.css
│   │       ├── global.css
│   │       └── dashboard.css
│   ├── tests/
│   └── vite.config.js
│
├── docs/
│   └── screenshots/
│
├── .gitignore
├── ARCHITECTURE.md
├── DEMO_SCRIPT.md
├── DEVELOPMENT_DEMO_ACCOUNTS.md
├── QA_REPORT.md
├── ROADMAP.md
├── README.md
├── package.json
└── package-lock.json
```

---

## Project Documentation

| Document | Description |
| :--- | :--- |
| [README.md](README.md) | Project overview, features, architecture, and setup instructions |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Technical architecture, API contracts, and design documentation |
| [QA_REPORT.md](QA_REPORT.md) | Automated testing and verification results |
| [DEMO_SCRIPT.md](DEMO_SCRIPT.md) | Structured application demonstration |
| [DEVELOPMENT_DEMO_ACCOUNTS.md](DEVELOPMENT_DEMO_ACCOUNTS.md) | Local demonstration account information |
| [ROADMAP.md](ROADMAP.md) | Planned improvements and future development |

---

## Deployment Considerations

ResolveHub is designed as a single-instance application using SQLite persistence.

### Production Build

```bash
npm run build
```

Express is configured to serve the generated frontend from `frontend/dist/` when `NODE_ENV=production`.

### Recommended Deployment Configuration

- Use an HTTPS reverse proxy such as Caddy or Nginx.
- Configure `NODE_ENV=production`.
- Set `COOKIE_SECURE=true`.
- Configure `TRUST_PROXY` according to the trusted reverse proxy topology.
- Generate a strong session secret of at least 32 characters.
- Configure the allowed frontend origin.
- Disable demonstration data seeding.
- Configure a persistent volume for the SQLite database.
- Restrict access to deployment secrets.
- Establish database backups and recovery procedures.
- Configure production accounts securely before allowing access.

### Scaling Considerations

SQLite and the in-memory login rate limiter are suitable for a single-instance deployment.

A future multi-instance architecture could require:

- Migration to PostgreSQL.
- Shared session storage.
- Distributed rate limiting using Redis or equivalent infrastructure.
- Centralized application monitoring.
- Additional infrastructure and security validation.

A public live deployment is not currently claimed by this README.

---

## Known Limitations

- The application uses synthetic demonstration data.
- The architecture is designed primarily for single-instance deployment.
- The current implementation uses SQLite instead of a distributed database system.
- The in-memory login rate limiter is not shared across multiple application instances.
- Multi-factor authentication is not currently implemented.
- Password-reset workflows are planned.
- Automated email and webhook notifications are planned.
- A dedicated WCAG AA accessibility audit has not been completed.
- Independent security auditing and production-scale load testing are outside the documented verification scope.

ResolveHub is intended to demonstrate software engineering concepts rather than serve as a production-certified enterprise IT service management platform.

---

## Future Roadmap

### Authentication and Security

- [ ] Multi-factor authentication
- [ ] Password-reset workflows
- [ ] Additional security testing

### Incident Management

- [ ] Email notifications
- [ ] Webhook integrations
- [ ] SLA breach warning notifications
- [ ] Ticket assignment notifications

### Analytics and Reporting

- [ ] CSV report exports
- [ ] PDF report exports
- [ ] Custom date-range controls

### Accessibility and Deployment

- [ ] Dedicated WCAG AA accessibility audit
- [ ] Production deployment validation
- [ ] Evaluation of multi-instance architecture

For further planning details, see [ROADMAP.md](ROADMAP.md).

---

## Engineering Learning Outcomes

ResolveHub provides a practical foundation for studying and demonstrating the following software engineering concepts:

- Full-stack web application architecture
- RESTful API design and HTTP request handling
- Component-based frontend development
- Relational database design
- SQL queries and database transactions
- Authentication and session management
- Authorization and role-based permissions
- Secure password storage
- Incident workflow state management
- Operational analytics and data visualization
- Automated frontend and backend testing
- Continuous integration
- Responsive interface development
- Technical documentation and deployment planning

---

## Author

<div align="center">

### Kalyan Dukka

**B.Tech Computer Science and Engineering (Data Science) | Class of 2027**

Software Engineering · Full-Stack Development · Data Science · Salesforce

<a href="https://github.com/kalyankarthik89">
  <img src="https://img.shields.io/badge/GitHub-kalyankarthik89-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" />
</a>

<a href="https://www.linkedin.com/in/kalyandukka">
  <img src="https://img.shields.io/badge/LinkedIn-Kalyan_Dukka-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" />
</a>

<a href="mailto:dukkakalyankarthik@gmail.com">
  <img src="https://img.shields.io/badge/Email-Contact_Me-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email" />
</a>

</div>

---

<div align="center">

**ResolveHub**

*Designed to explore practical full-stack software engineering through structured IT service management workflows.*

If you find this project useful, consider giving the repository a star.

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=0:0F172A,50:1D4ED8,100:0EA5E9&height=120&section=footer" alt="ResolveHub Footer" />

</div>
