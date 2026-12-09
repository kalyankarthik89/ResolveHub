# ResolveHub — System Architecture

## 1. Overview
**ResolveHub** is an enterprise IT Service Desk & Incident Management System modeled after ITIL-aligned service management platforms. It follows a decoupled client-server architecture with a React SPA frontend (`Recharts 3`, `Lucide React`, `React Router`) communicating over same-origin JSON/REST with an Express.js API server backed by SQLite (`better-sqlite3`).

## 2. High-Level Architecture

```
+---------------------------+        Vite Dev Proxy (/api)        +---------------------------+
|      Frontend (SPA)       | ----------------------------------> |    Backend (REST API)     |
|  React + Vite + Recharts  |  Same-Origin Cookies + X-CSRF-Token |  Node.js + Express.js     |
|  AuthContext + RBAC UI    | <---------------------------------- |  Sessions + RBAC + SQL    |
+---------------------------+                                     +-------------+-------------+
                                                                                |
                                                                                | better-sqlite3
                                                                                v
                                                                  +-------------+-------------+
                                                                  |     SQLite Database       |
                                                                  |  (WAL mode + FK enforced) |
                                                                  +---------------------------+
```

### Architectural Layers (Backend)
1. **Security & Middleware (`backend/src/security/`, `backend/src/middleware/`)**:
   - `helmet` security headers (explicit CSP, `X-Content-Type-Options`, `Referrer-Policy`).
   - Restricted `cors` allowlist with `credentials: true` and `256kb` JSON body limit.
   - `attachSession`, `requireAuth`, `requireRole`, `createCsrfAndOriginMiddleware`, `createLoginRateLimiter`, and sanitized `errorHandler`.
2. **Routes & Controllers (`backend/src/routes/`, `backend/src/controllers/`)**: `health`, `auth`, `incidents`, `users`, `dashboard`, `analytics`.
3. **Validators (`backend/src/validators/`)**: Input validation for auth, users, incidents, allowlisted SQL sorting, and UTC date-range analytics parameters (`7d`, `30d`, `90d`, `all`, or `YYYY-MM-DD` bounds).
4. **Services & Repositories (`backend/src/services/`, `backend/src/repositories/`)**: Parameterized SQLite queries, transactional multi-table writes, SLA calculations, RBAC enforcement, and SQL aggregation queries.

### Architectural Layers (Frontend)
1. **Auth & Accessibility Hooks (`frontend/src/context/AuthContext.jsx`, `frontend/src/hooks/useAbortableQuery.js`, `frontend/src/hooks/useDialogAccessibility.js`)**: Session restoration, role-protected routing (`ProtectedRoute`), `AbortController`-managed API queries, and modal/drawer focus trapping and restoration.
2. **Pages (`frontend/src/pages/`)**: `LoginPage`, `DashboardPage` (operational overview & Recharts visualizations), `IncidentsPage` (CRUD + URL-synced filters + responsive table + detail drawer with SLA countdown), `AnalyticsPage` (trends, distribution, SLA performance, team workload), `TeamPage`, `SettingsPage`, `UnauthorizedPage`.
3. **Design System (`frontend/src/styles/`)**: CSS custom properties (`tokens.css`), layout primitives (`global.css`), dashboard/KPI/chart components (`dashboard.css`), and responsive incident table/card styles (`Incidents.css`).

## 3. Authentication & Security Architecture

| Control | Implementation |
|---|---|
| Password Hashing | Node.js `crypto.scrypt` (`N=16384, r=8, p=1`, 16-byte random salt, 64-byte key) + `crypto.timingSafeEqual` + dummy hash timing equalization |
| Session Store | SQLite `sessions` table storing `HMAC-SHA256(token)` (`token_hash`), `csrf_token`, `expires_at`, `revoked_at` |
| Session Cookies | `resolvehub_sid` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in HTTPS/production) |
| CSRF Defense | Origin/Referer verification + session-bound `X-CSRF-Token` header validated via `timingSafeEqual` on `POST`/`PATCH`/`DELETE` |
| Identity Derivation | `requesterId`, `actorId`, and `authorId` always derived from `req.user.id`; explicit spoofing attempts rejected with `403 IDENTITY_SPOOFING_REJECTED` |

## 4. Analytics Metric Definitions & Authorization

### Metric Calculation Rules (UTC, Non-Archived Only)
Every analytics query filters `i.archived_at IS NULL` (excluding archived tickets) and applies optional UTC date bounds (`created_at >= startAt`, or `COALESCE(resolved_at, closed_at)` for resolved trend buckets):
- **Total Active / Open / In Progress / Resolved / Closed**: Counts of non-archived incidents by `status`.
- **Critical Unresolved**: `priority = 'critical' AND status IN ('open', 'in_progress')`.
- **Overdue Unresolved (Active SLA Breach)**: `status IN ('open', 'in_progress') AND sla_due_at < nowUtc`.
- **Approaching SLA (Next 24h)**: `status IN ('open', 'in_progress') AND sla_due_at >= nowUtc AND sla_due_at <= nowUtc + 24h`.
- **Resolved On-Time vs. Resolved Late**: Among `status IN ('resolved', 'closed')` with non-null `sla_due_at` and `completion = COALESCE(resolved_at, closed_at)`, on-time satisfies `completion <= sla_due_at` and late satisfies `completion > sla_due_at`.
- **SLA Compliance Rate**: `(resolvedOnTimeCount / (resolvedOnTimeCount + resolvedLateCount)) * 100` rounded to 1 decimal place (`null` when denominator is `0`).
- **Average Resolution Time (Hours)**: `AVG((julianday(COALESCE(resolved_at, closed_at)) - julianday(created_at)) * 24.0)` computed **strictly** on resolved/closed incidents (`null` when 0 resolved tickets exist).
- **Team Workload**: SQL `LEFT JOIN` from active `admin` and `agent` users to non-archived assigned incidents (`activeAssignedCount`, `resolvedAssignedCount`, `overdueAssignedCount`, `totalAssignedCount`), plus `unassignedActiveCount` and `unassignedCriticalCount`.

### Analytics Authorization Matrix
- **Administrator (`admin`)**: Full `GET /api/dashboard/summary` (`scope: 'system'`) and all `/api/analytics/*` endpoints.
- **Support Agent (`agent`)**: `GET /api/dashboard/summary` (`scope: 'operational'`, includes `myAssignedActiveCount` and `unassignedCount`) and `/api/analytics/*` (team workload omits emails/admin fields).
- **Requester (`requester`)**: `GET /api/dashboard/summary` (`scope: 'personal'`, strictly filtered by `requester_id = req.user.id`, `unassignedCount: null`, internal notes/audit details omitted). All `/api/analytics/*` endpoints return `403 FORBIDDEN`.

## 5. REST API Endpoints (21 Total)

- **Health (1)**: `GET /api/health`
- **Authentication (4)**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`
- **Incidents (8)**: `GET /api/incidents`, `POST /api/incidents`, `GET /api/incidents/:id`, `PATCH /api/incidents/:id`, `DELETE /api/incidents/:id`, `GET /api/incidents/:id/comments`, `POST /api/incidents/:id/comments`, `GET /api/incidents/:id/audit-logs`
- **Users (3)**: `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id`
- **Dashboard & Analytics (5)**: `GET /api/dashboard/summary`, `GET /api/analytics/trends`, `GET /api/analytics/distribution`, `GET /api/analytics/sla`, `GET /api/analytics/team-workload`
