# Microsoft 365 Collaboration Support Lab — Phase 1 Report

> **Portfolio Prototype Disclaimer:** The **Microsoft 365 Collaboration Support Lab** in ResolveHub is an independent AI-assisted software engineering portfolio prototype built around documented troubleshooting procedures and simulated IT service desk workflows. It does **not** integrate with a live Microsoft 365 enterprise tenant, does **not** claim Microsoft certification or actual enterprise administration, and is **not** affiliated with or endorsed by HCLTech or Microsoft.

---

## 1. Baseline Verification Summary

Before implementing Phase 1 on branch `feature/m365-support-lab`:
- **Dependencies:** Cleanly installed via `npm ci`, `npm --prefix backend ci`, and `npm --prefix frontend ci` (0 vulnerabilities).
- **Database Seeding:** Created gitignored `backend/.env` and executed `npm --prefix backend run seed`, creating 8 demo users and 30 synthetic incidents (`INC-1001` through `INC-1030`).
- **Baseline Tests:** `39/39` passed (`28/28` backend tests across 4 files; `11/11` frontend tests across 3 files).
- **Baseline Production Build:** `npm run build` succeeded (`2,286` modules transformed into `frontend/dist/`).
- **Baseline App Launch:** `npm run dev` started both Express API (`http://localhost:3001`) and Vite SPA (`http://localhost:5173`).

---

## 2. Phase 1 Implementation Summary

### Database & Migration Safety
- Added `kb_articles` table and three indexes (`idx_kb_articles_platform`, `idx_kb_articles_support_level`, `idx_kb_articles_requester_visible`) to [`backend/src/db/schema.sql`](backend/src/db/schema.sql) using `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`.
- Added idempotent `seedKnowledgeBase(db)` in [`backend/src/db/seed.js`](backend/src/db/seed.js) and invoked it on server startup in [`backend/src/server.js`](backend/src/server.js) using `ON CONFLICT(article_code) DO UPDATE` so existing `users`, `incidents`, `incident_comments`, `incident_audit_logs`, and `sessions` data is never deleted or reset.

### Read-Only Knowledge Base REST API (2 New Endpoints — 23 Total)
- `GET /api/kb/articles`: Authenticated endpoint supporting `search`, `platform`, `supportLevel`, `page`, and `limit` (max 50), returning paginated runbooks and live `facets` counts.
- `GET /api/kb/articles/:id`: Authenticated endpoint accepting numeric ID or `KB-M365-XXX` article code.
- **Role-Based Content Visibility:** When authenticated as `requester`, `internalProcedures` and `internalEscalationNote` are stripped from API responses, internal-only search columns are excluded from `search` queries, and any article with `requester_visible = 0` returns HTTP `403`.

### 16 Official-Doc-Backed Microsoft 365 Runbooks
Implemented in [`backend/src/db/kbSeedData.js`](backend/src/db/kbSeedData.js) across five platforms, with verified HTTP 200 Microsoft Learn / Microsoft Support links, confirmed facts vs. possible causes, OS/client distinctions (`Windows`, `macOS`, `Web Browser`, `Mobile`), safe security practices (never disabling MFA/AV or requesting passwords/tokens), and `verificationStatus: 'documentation-based'`:
1. `KB-M365-001` — Teams Sign-In Loops and Authentication Failures (`Microsoft Teams`, `L1`)
2. `KB-M365-002` — Microphone and Camera Not Working During Teams Meetings (`Microsoft Teams`, `Self-Service`)
3. `KB-M365-003` — Unable to Join Microsoft Teams Meetings (`Microsoft Teams`, `L1`)
4. `KB-M365-004` — Screen-Sharing Failures, Black Screens, and Collaboration Blocks (`Microsoft Teams`, `L1`)
5. `KB-M365-005` — Access Denied or "You Need Permission" When Opening SharePoint Documents (`SharePoint`, `L1`)
6. `KB-M365-006` — SharePoint Site and Document-Library Permission Inheritance Issues (`SharePoint`, `L2`)
7. `KB-M365-007` — SharePoint External File-Sharing Errors and Guest Access Failures (`SharePoint`, `L2`)
8. `KB-M365-008` — Outlook Not Sending or Receiving Email (`Microsoft Outlook`, `L1`)
9. `KB-M365-009` — Outlook Mailbox Synchronization and Exchange Connectivity Problems (`Microsoft Outlook`, `L2`)
10. `KB-M365-010` — Outlook Calendar Permissions and Shared Mailbox Access Issues (`Microsoft Outlook`, `L2`)
11. `KB-M365-011` — OneDrive Files Stuck in Synchronization ("Processing Changes") (`Microsoft OneDrive`, `L1`)
12. `KB-M365-012` — OneDrive Insufficient Storage, Read-Only Site, and Quota Sync Errors (`Microsoft OneDrive`, `L1`)
13. `KB-M365-013` — OneDrive File Sharing Links and Permission Access Errors (`Microsoft OneDrive`, `L1`)
14. `KB-M365-014` — OneDrive Deleted File Recovery and File Version History Restoration (`Microsoft OneDrive`, `Self-Service`)
15. `KB-M365-015` — Microsoft Entra ID MFA, Account Lockout, and Authentication Problems (`Microsoft 365 & Entra ID`, `L2`)
16. `KB-M365-016` — Microsoft 365 Service Interruption Triage and Incident Escalation (`Microsoft 365 & Entra ID`, `L2`)

### Frontend UI & Learning Documentation
- Added **Knowledge Base** navigation link in [`Sidebar.jsx`](frontend/src/components/layout/Sidebar.jsx), routes `/knowledge-base` and `/knowledge-base/:articleId` in [`App.jsx`](frontend/src/App.jsx), and breadcrumbs/header metadata in [`AppShell.jsx`](frontend/src/components/layout/AppShell.jsx).
- Built [`KnowledgeBasePage.jsx`](frontend/src/pages/KnowledgeBasePage.jsx), [`KbArticleDetail.jsx`](frontend/src/components/kb/KbArticleDetail.jsx), and [`KnowledgeBase.css`](frontend/src/components/kb/KnowledgeBase.css) using existing navy/white/slate design tokens.
- Authored [`docs/M365_FUNDAMENTALS.md`](docs/M365_FUNDAMENTALS.md) and [`docs/M365_PRACTICE_CHECKLIST.md`](docs/M365_PRACTICE_CHECKLIST.md).

---

## 3. Automated Testing, Production Build & Browser Verification

- **Backend Tests (`NODE_ENV=test ENABLE_DEMO_SEED=false npm run test:backend`):** `34/34` passed across 5 files (`health`, `incidents`, `auth`, `analytics`, and `kb`).
- **Frontend Tests (`npm run test:frontend`):** `14/14` passed across 4 files (`App`, `IncidentsPage`, `DashboardAndAnalytics`, and `KnowledgeBasePage`).
- **Total Automated Tests:** `48/48` passing across 9 test files.
- **Production Build (`npm run build`):** Passed (`2,290` modules transformed into `frontend/dist/`).
- **Browser Verification (`http://localhost:5173/knowledge-base`):**
  - Verified at desktop (`1440x900`) and mobile (`390x844`) viewports with 0 console errors and 0 horizontal page overflow.
  - Verified platform pills, support-level filter, reset controls, `KB-M365-001` detail view, interactive diagnostic checklist state, and mobile sidebar toggle.
  - Captured screenshots:
    - [`docs/screenshots/knowledge-base-desktop.png`](docs/screenshots/knowledge-base-desktop.png)
    - [`docs/screenshots/knowledge-base-detail-desktop.png`](docs/screenshots/knowledge-base-detail-desktop.png)
    - [`docs/screenshots/knowledge-base-mobile.png`](docs/screenshots/knowledge-base-mobile.png)

---

## 4. Remaining Limitations

- All 16 runbooks have `verificationStatus: 'documentation-based'` (procedures were verified against official Microsoft documentation rather than executed against a live enterprise Microsoft 365 tenant).
- Knowledge Base content is read-only by design for Phase 1; interactive KB-to-incident linking and guided triage workflows are planned for Phase 2.
- On narrow mobile viewports (`390px`), long page titles in the top header truncate with an ellipsis (`Microsoft ...`) to preserve single-row alignment with the API status badge and user menu.
