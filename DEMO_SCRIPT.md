# ResolveHub — 90-Second Recruiter & Portfolio Demo Script

This script walks through **ResolveHub** in 90 seconds using the local development environment (`npm run dev`). All data shown is synthetic demonstration data; **never enter passwords on camera or show `backend/.env` files, cookies, or terminal secrets**.

> **Recording Tip**: Sign in *off-camera* or pause/mask typing when entering the local demonstration password. Keep browser DevTools closed unless showing network/accessibility behavior cleanly, and resize to `1440x900` for desktop and `390x844` for mobile.

---

## Pre-Recording Checklist

- Local SQLite database seeded cleanly (`npm --prefix backend run seed`) with clean synthetic incidents (`INC-1001`–`INC-1030`).
- Two browser profiles/tabs ready (or quick login swap):
  1. Administrator (`priya.nair@resolvehub.demo`)
  2. Requester (`sophia.patel@resolvehub.demo`) for the RBAC step
- Terminal ready at project root with test command pre-typed (not exposing `.env`).

---

## Timeline (0:00 – 1:30)

### 0:00 – 0:10 | Sign-In & Security Overview (`/login`)
- **Action**: Show the `/login` screen cleanly, hover over email/password fields, toggle password visibility without revealing real `.env` credentials, then cut or sign in cleanly as Administrator (**Priya Nair**).
- **Narration**: *"ResolveHub is an IT Service Desk & Incident Management system built with React, Express, and SQLite. Authentication uses server-side sessions persisted in SQLite as HMAC-SHA256 digests inside HttpOnly cookies, salted scrypt password hashing, login rate limiting, and CSRF token verification."*

### 0:10 – 0:22 | Operational Dashboard (`/`)
- **Action**: Land on the **Service Desk Overview** dashboard. Point to the 4 database-driven KPI cards, the **Incident Volume Trend** and **Priority Distribution** Recharts charts, and switch the date filter (e.g., `All data` -> `Last 30 days` -> `All data`). Click a KPI or category link if helpful.
- **Narration**: *"The operational dashboard aggregates live SQLite metrics—tracking active incidents, overdue SLAs, and MTTR calculated strictly from resolved tickets so open tickets never skew resolution averages."*

### 0:22 – 0:36 | Incident Creation (`/incidents`)
- **Action**: Navigate to **Incidents** (or click `+ New Incident`), open the **Create Incident** modal, fill out a realistic IT ticket (e.g., Title: `Corporate VPN split-tunnel DNS fallback failing`, Category: `VPN`, Priority: `High`), optionally assign an agent, and submit.
- **Narration**: *"Support staff and employees can log categorized incidents with matrixed severity and automatic SLA due dates computed in UTC inside transactional SQLite writes."*

### 0:36 – 0:48 | Assignment & Workflow Status Update (`/incidents`)
- **Action**: Click the newly created ticket (or an open unassigned incident) to open **Edit**, change assignee and transition status from `open` -> `in_progress`, and save. Briefly mention `422` workflow transition validation.
- **Narration**: *"Every workflow update enforces valid ITIL-aligned status transitions on the backend and logs field-level changes inside an immutable audit trail."*

### 0:48 – 1:00 | Comments, Internal Notes & Audit History (Incident Detail Drawer)
- **Action**: Open the incident's slide-over detail drawer, inspect the **SLA Deadline** countdown, add an **Internal work note** (amber badge) and a **Public reply**, and scroll to the **Audit History** timeline. Close the drawer using the `Escape` key.
- **Narration**: *"Engineers can collaborate via internal work notes—strictly redacted from end-user API responses—while every assignment, status change, and comment is recorded against the session's authenticated actor."*

### 1:00 – 1:10 | Operational Analytics (`/analytics`)
- **Action**: Navigate to **Analytics** and briefly scroll through **Incident Volume Trends**, **SLA Performance by Priority**, and **Support Team Workload** (showing assigned active/resolved load and the unassigned queue).
- **Narration**: *"The Analytics workspace breaks down SLA compliance, overdue versus late-resolved queues, and per-agent workload across 7-day, 30-day, 90-day, and full-history windows."*

### 1:10 – 1:20 | Role-Based Access Control (`admin` vs `requester`)
- **Action**: Switch to the Requester session (**Sophia Patel**). Show that **Analytics** and **Team Directory** are absent from navigation, dashboard KPIs reflect only Sophia's personal scope (`scope: personal`), and internal work notes are omitted in the incident drawer.
- **Narration**: *"Authorization is enforced on every backend route and query—requesters see only their own tickets and personal summary, never another user's incidents, internal notes, or global analytics."*

### 1:20 – 1:25 | Mobile Responsiveness (`390x844`)
- **Action**: Toggle responsive viewport (`390x844`) on Dashboard and Incidents to show the slide-over mobile navigation drawer and stacked incident card layout with zero horizontal overflow.
- **Narration**: *"The interface adapts cleanly down to mobile viewports with responsive card layouts and keyboard focus management."*

### 1:25 – 1:30 | Automated Tests & Architecture Close
- **Action**: Switch briefly to terminal or [`README.md`](README.md) architecture diagram and run `NODE_ENV=test ENABLE_DEMO_SEED=false npm test` showing `28` backend + `11` frontend passing tests and a clean `vite build`.
- **Narration**: *"All RBAC rules, SLA calculations, CSRF protections, and UI flows are backed by 39 automated Supertest and React Testing Library tests plus GitHub Actions CI. Thanks for watching."*
