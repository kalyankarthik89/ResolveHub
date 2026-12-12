# Microsoft 365 Collaboration Support Lab · Phase 2 recovery

Recovered in place on `feature/m365-support-lab`. At inspection, Git showed 21 modified tracked files and 13 untracked implementation files. All 34 backend and 14 frontend tests passed before recovery edits. The sandbox initially blocked the API tests from binding loopback sockets. Running them with loopback access confirmed the baseline.

| Workflow | Present at recovery | Result |
| --- | --- | --- |
| Incident-to-runbook matching | Ranked recommendations, manual links, incident panel and API | Teams sign-in scenario recommended KB-M365-001. Authenticated linking passed. |
| Persistent checklists | SQLite diagnostic sessions, step snapshots, findings and status controls | A completed step and its finding survived closing and reopening a file-backed database. |
| Structured triage | Platform, scope, impact, urgency, client evidence, priority suggestion and confirmation | Saved simulated evidence survived reseeding. Selecting Other now clears a previous incident platform. |
| Simulated scenarios | 12 catalog entries and 12 seeded tickets with triage | Verified seed count and repeat seeding. Existing-ticket triage backfill now checks scenario identity. Staff can read investigation paths at GET /api/m365/scenarios. |
| Escalation handoff | Internal handoff form, destination, blockers, attempted actions and assignment handling | Recorded a simulated Teams support handoff. Internal workflow events are filtered from requester audit and dashboard activity. |
| Resolution verification | Cause, action, verification method, confirmation, outcome, transition and audit writes | Verified resolution and its status change on the escalated incident through the authenticated API. |
| Support analytics | SQL aggregates and authenticated API, with dashboard data present but undisplayed | Staff dashboard now shows simulated and other local incident counts, links, completed steps and escalated incidents within the selected range. |

Recovery also aligned troubleshooting writes with incident ownership. Agents can claim an unassigned ticket through the existing incident editor before working on it. The CORS method list now includes PUT for the triage and resolution forms. Existing session, CSRF and foreign-key mechanisms remain in use.

## Verification

- `npm test` passed 49 tests across 10 files (35 backend, 14 frontend). One new integration test exercises the simulated Teams workflow, requester visibility, CSRF, reseeding, disk persistence and a clean SQLite foreign-key check.
- `npm run build` succeeded with the installed Vite 6.4.6 and transformed 2,295 modules.
- Browser smoke check used the built React UI, a loopback API and an isolated in-memory demo database. Signed in as a demo administrator, observed 12 simulated scenarios on the dashboard, searched for SIM-1001 and opened its Runbooks & Checklist tab. The Teams sign-in runbook appeared among its recommendations.
- The API suite exercised writes. Browser checks covered navigation and recommendations only. The remaining scenarios were seeded but were not individually worked to resolution. Existing README screenshots predate this recovery.

## Scope

All Microsoft 365 scenarios, diagnostic findings and handoffs are simulated or documentation-based. Verification records describe what the lab operator entered. ResolveHub has no live Microsoft 365 tenant connection, and escalation records stay in the local database.
