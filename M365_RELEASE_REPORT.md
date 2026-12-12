# ResolveHub Microsoft 365 Collaboration Support Lab release QA

**Local release checks passed.** The branch was clean at intake at `cc2e978` on `feature/m365-support-lab`. The release preparation changes are pending review. All Microsoft 365 scenarios and tenant-side outcomes are simulated.

## Implementation and verification

| Area | Evidence |
| --- | --- |
| Data and API | 39 Express method/path endpoints and 13 application tables in migrated SQLite, excluding SQLite internals. |
| Knowledge Base | 16 documentation-based runbooks across Teams, SharePoint, Outlook, OneDrive and Microsoft 365/Entra ID. Browser platform filter plus “sign-in” search returned one Teams article. Tests cover role-based visibility and article lookup. |
| Guided support | Seven workflows cover runbook recommendations and linking, persistent checklists, structured triage, simulated incidents, L1-to-L2 handoff, verified resolution with audit history, and operational support analytics. |
| Scenario QA | All 12 tickets had a matching scenario reference, simulation flag, same-platform runbook, investigation path of at least three steps, expected outcome, verification criteria and permission guidance. Each designated runbook appeared among its incident's recommendations. Reviewed the paths for scope isolation, handoff and verification. |
| Representative API workflows | SIM-1001 (Teams sign-in), SIM-1004 (SharePoint access), SIM-1006 (Outlook mail), SIM-1009 (OneDrive sync) and SIM-1011 (Entra MFA) each passed authenticated triage, priority confirmation, runbook linking, checklist update and resolution readback. Resolution entries used synthetic evidence. The other seven cases received catalog and recommendation checks. |
| Authorization and audit | Existing suites exercised admin-only management, requester ownership and internal-note restrictions, agent assignment, CSRF and actor attribution. The Teams integration test checked internal triage visibility, requester audit filtering, handoff, resolution and saved step data after closing and reopening SQLite. |
| Migration | Built a database from the Phase 1 schema at `81dfb57`, seeded 30 tickets and eight users, opened it with the current initializer, then seeded Phase 2. Compared every prior incident field and complete user rows including password hashes. All survived, 12 simulated tickets were added and SQLite's foreign-key check returned zero rows. The existing legacy migration test also passed. |
| Tests and production build | 35 backend tests in six files and 14 frontend tests in four files passed, 49 total. Final working-tree production build passed with Vite 6.4.6 and 2,295 modules transformed. |
| Clean installation and CI | Exported a clean Git source snapshot into a temporary directory. Installed root, backend and frontend lockfiles with npm ci using the local offline cache. Ran tests and production build there and verified the release code changes against that installation. Final working-tree check used the CI test environment and build command. The existing Node 24 workflow already installs all three lockfiles, runs both suites and builds on PRs into main. Remote CI for these release changes is pending. |

## Browser checks and screenshots

Used the built UI with a loopback API and an isolated seeded database. Signed in as a demo administrator, selected SIM-1001, saved triage, linked KB-M365-001 and completed a diagnostic step. Reloaded, reopened the ticket and observed one completed step and eight pending. Submitted an L2 handoff and saved a resolution record. The incident row changed to Resolved. The staff dashboard showed 12 simulated tickets, one runbook link, one completed step and one escalated incident.

At 390 × 844, the dashboard initially overflowed to 826 px. Corrected the single-column grid sizing and verified both the dashboard and Knowledge Base at a document width of 390 px. Mobile navigation reached the Knowledge Base. Desktop captures are 1280 × 720 application viewports.

| Screen | Screenshot |
| --- | --- |
| Knowledge Base search and platform filter | [m365-knowledge-base.jpg](docs/screenshots/m365-knowledge-base.jpg) |
| Ticket triage and evidence | [m365-triage.jpg](docs/screenshots/m365-triage.jpg) |
| Persistent diagnostic checklist | [m365-checklist.jpg](docs/screenshots/m365-checklist.jpg) |
| Saved simulated handoff | [m365-escalation.jpg](docs/screenshots/m365-escalation.jpg) |
| Support analytics | [m365-analytics.jpg](docs/screenshots/m365-analytics.jpg) |

The incident detail mapper omitted the simulation flag, platform and scenario reference even though the query selected them. Restored those fields, extended the existing integration assertion and verified the drawer's simulation label. Corrected dashboard wording that counted simulated tickets as live user records.

## Publication audit and limitations

- Reviewed the staged index (empty at intake), tracked paths and the five commits reachable from the feature tip, covering 178 unique Git blobs. Checked paths for environment files, databases, dependency/build directories, editor or agent state and private-key files. Scanned text for recognizable cloud keys, GitHub tokens, private-key headers, token strings, password/secret literals and machine-specific user paths.
- No actual credential or private database was identified. Candidate literals were associated with test fixtures, example configuration or form markup. Local backend environment configuration, database files, dependencies and build output are ignored. Demo initialization still uses the operator's locally configured password.
- Personal information exists in the portfolio: README contact details and Git author identity. Author metadata includes personal email addresses at `fdc488c`, `81dfb57` and `cc2e978`. Review the visibility of these details before publication. The screenshots show synthetic demo identities. Git history was left intact.
- This was a focused release review. Pattern scanning cannot certify the absence of every secret. Browser mutation checks used the administrator role on the Teams case. API tests covered other roles. Mobile checks covered dashboard and KB navigation. No live tenant, privileged Microsoft 365 remediation, production deployment or remote workflow run was exercised.

## Resume bullets for a portfolio projects section

- Built a simulated Microsoft 365 collaboration support lab with 16 documentation-based runbooks and 12 practice incidents across five service areas.
- Implemented incident triage, persistent diagnostic checklists, L1-to-L2 handoffs and audited resolution verification using React, Express and SQLite.
- Validated five representative simulated workflows, checked all 12 scenario-to-runbook associations and verified 49 passing automated tests plus a successful production build.

## Commit, push and open the pull request

Run from the repository root after reviewing the contact information and release diff. The commands below are for the maintainer.

```bash
git switch feature/m365-support-lab
git status --short --branch
git diff --check
git add -- README.md M365_RELEASE_REPORT.md docs/M365_INTERVIEW_GUIDE.md \
  backend/src/repositories/incident.repository.js backend/tests/m365Lab.test.js \
  frontend/src/pages/DashboardPage.jsx frontend/src/styles/global.css \
  docs/screenshots/m365-knowledge-base.jpg docs/screenshots/m365-triage.jpg \
  docs/screenshots/m365-checklist.jpg docs/screenshots/m365-escalation.jpg \
  docs/screenshots/m365-analytics.jpg
git diff --cached --stat
git diff --cached --check
git commit -m "Verify Microsoft 365 support lab and prepare portfolio release"
git push -u origin feature/m365-support-lab
gh pr create --draft --base main --head feature/m365-support-lab \
  --title "Release Microsoft 365 Collaboration Support Lab" \
  --body "Adds the simulated collaboration support lab, verified workflows, screenshots, interview guide and release QA report."
gh pr checks feature/m365-support-lab --watch
```

Before merging, open the PR's Checks tab and confirm **ResolveHub CI / Test & Build (Node.js 24)** passed for the latest feature commit. Inspect the installation, test and build logs. If the check is absent, pending or failed, investigate before marking the draft ready. After any fix, push it and verify the new run.
