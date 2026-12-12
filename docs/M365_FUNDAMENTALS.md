# Microsoft 365 Collaboration Support Fundamentals

> **Note:** This guide is part of the **Microsoft 365 Collaboration Support Lab** inside ResolveHub — an independent AI-assisted portfolio prototype built for IT Service Desk, Collaboration Services, and Technical Support learning. It is not affiliated with Microsoft or HCLTech.

---

## 1. What Microsoft 365 Is

**Microsoft 365** is Microsoft's cloud-based productivity, collaboration, communication, and identity ecosystem. Rather than installing isolated desktop programs on a single computer, Microsoft 365 connects desktop apps, web apps, mobile apps, and cloud services behind a single organizational identity.

For an IT Service Desk or Collaboration Services Engineer, Microsoft 365 primarily revolves around five interconnected pillars:
1. **Microsoft Teams** — Real-time chat, channels, audio/video meetings, and file collaboration.
2. **SharePoint Online** — Team sites, intranet portals, and shared document libraries with structured permissions.
3. **OneDrive for Business** — Personal work cloud storage, file synchronization, and ad-hoc document sharing.
4. **Exchange Online & Outlook** — Enterprise email, calendaring, shared mailboxes, and resource rooms.
5. **Microsoft Entra ID** — Cloud identity provider handling sign-in, Single Sign-On (SSO), Multi-Factor Authentication (MFA), and Conditional Access.

---

## 2. Microsoft 365 vs. Traditional Office Applications

| Dimension | Traditional Perpetual Office (e.g., Office 2019/2021) | Microsoft 365 (Cloud Subscription) |
| :--- | :--- | :--- |
| **Licensing Model** | One-time purchase tied to a device | User-based subscription (monthly/annual) across multiple devices |
| **Feature Updates** | Security patches only; no new feature releases | Continuous feature, security, and cloud integration updates |
| **Storage & Collaboration** | Primarily local disk or on-premises file shares | Cloud-first (OneDrive & SharePoint) with real-time co-authoring & version history |
| **Identity & Access** | Local device login or basic activation key | Microsoft Entra ID sign-in, MFA, SSO, and policy-based access |
| **Support Focus** | Local installation repair and `.pst` files | Identity/tokens, cloud sync, permissions, mail flow, and service health |

**Practical Example:** If a user edits a spreadsheet in traditional Office, they email `Budget_v3_FINAL.xlsx` back and forth. In Microsoft 365, the file lives in SharePoint or OneDrive, multiple people co-author simultaneously, and Version History restores prior edits without duplicate attachments.

---

## 3. Microsoft Teams and Collaboration

**Microsoft Teams** is the central workspace hub for chat, meetings, calling, and teamwork. Under the hood, Teams is not an island:
- **Chat files** (1:1 and group chats) are stored in the sender's **OneDrive**.
- **Team / Channel files** are stored in a **SharePoint** document library created for that Team.
- **Meetings & Calendars** synchronize with the user's **Exchange Online** mailbox.
- **Sign-in & Policies** are enforced by **Microsoft Entra ID** and Teams Admin Center policies.

**Why Support Engineers Care:** A "Teams file error" is often a **SharePoint/OneDrive permission issue**, and a "Teams calendar missing" issue is often an **Exchange Online mailbox or authentication issue**.

---

## 4. SharePoint Sites and Document Libraries

**SharePoint Online** provides shared organizational storage organized into **Sites**, **Document Libraries**, and **Folders/Files**.
- **Permission Inheritance:** By default, a document library inherits permissions from its parent SharePoint site (Owners = Full Control, Members = Edit, Visitors = Read). Admins or Site Owners can *break inheritance* to assign unique permissions to a specific library or folder.
- **External Sharing Controls:** Sharing outside the organization requires *both* the tenant-level policy AND the site-level policy to permit it. The more restrictive policy always wins.
- **Common Support Trap:** Users often see "Access Denied" because their browser is signed in with a personal Microsoft account instead of their corporate Microsoft 365 account. Testing in an Incognito/Private browser isolates account mismatch immediately.

---

## 5. OneDrive Personal Cloud Storage

**OneDrive** provides cloud storage for an individual user (`My files`) and includes a desktop sync client on Windows and macOS.
- **Files On-Demand:** Displays cloud files in File Explorer or Finder without downloading every byte to the local hard drive until opened.
- **Recycle Bin & Version History:** Deleted items move to the OneDrive Recycle Bin (and for work/school accounts, a Second-Stage Recycle Bin). Previous file versions can be restored from the web interface even if local sync is unhealthy.
- **Common Sync Issues:** Long file paths, illegal characters, open/locked files, full local disks, or syncing >300,000 items across SharePoint libraries cause "Processing changes" sync stalls.

---

## 6. Outlook and Exchange Online

**Exchange Online** is the cloud email and calendaring server; **Outlook** (Classic Outlook for Windows, New Outlook, Outlook for Mac, Outlook on the Web / OWA, and Outlook Mobile) is the client app.
- **Outlook on the Web (OWA — `https://outlook.office.com`):** Your fastest diagnostic tool. If sending/receiving works in OWA, Exchange Online is healthy and the problem is local to the user's desktop profile, OST cache, or Work Offline toggle.
- **Shared Mailboxes:** Team addresses like `support@company.com` or `invoices@company.com` do not use standalone passwords. Users access them via **delegation**:
  - **Full Access** allows reading and managing folders.
  - **Send As** or **Send on Behalf** is required separately to send mail from the shared address.

---

## 7. Microsoft Entra ID

**Microsoft Entra ID** (formerly Azure Active Directory / Azure AD) is Microsoft's cloud identity and access management (IAM) directory. Every Microsoft 365 user account, group, application registration, and sign-in policy lives in Entra ID.
- When a user signs into Teams, Outlook, SharePoint, or OneDrive, Microsoft Entra ID verifies who they are, checks **Conditional Access** rules (e.g., MFA required, compliant device required), and issues short-lived **OAuth 2.0 / Modern Authentication tokens**.

---

## 8. Authentication vs. Authorization

Understanding this distinction resolves many service desk tickets quickly:
- **Authentication (AuthN — "Who are you?"):** Proving identity via password + MFA, passwordless Authenticator, or FIDO2 security key. Failure produces sign-in errors, credential loops, or `AADSTS` authentication codes.
- **Authorization (AuthZ — "What are you allowed to do?"):** Checking licenses, group memberships, SharePoint Read/Edit permissions, or Exchange Full Access / Send As rights. A user can be **authenticated** cleanly and still receive **403 Forbidden / Access Denied** because they lack **authorization** on that file or mailbox.

---

## 9. Multi-Factor Authentication (MFA)

**MFA** requires at least two independent verification factors:
1. Something you know (password or PIN)
2. Something you have (Microsoft Authenticator app, SMS/voice phone, FIDO2 key)
3. Something you are (biometrics like Windows Hello / Face ID / Touch ID)

**Golden Support Security Rules:**
- **NEVER** ask a user for their password, MFA 6-digit code, push approval, or recovery codes.
- **NEVER** recommend disabling MFA globally or bypassing Conditional Access as a troubleshooting shortcut.
- If a user loses or replaces their phone, verify their identity through approved company verification procedures and escalate to an authorized admin to trigger **Require re-register multifactor authentication** or issue a Temporary Access Pass.

---

## 10. Microsoft 365 Licensing Fundamentals

Licenses control which cloud workloads a user account is entitled to use:
- An active Entra ID account without a Microsoft 365 license cannot open an Exchange Online mailbox, Teams workspace, or OneDrive site.
- Admins assign licenses (such as Microsoft 365 Business Standard/Premium or Enterprise E3/E5) and can toggle individual service plans (e.g., Teams, Exchange Online, SharePoint) inside a license.
- **Support Tip:** When a new hire sees "You're missing out" in Teams or has no mailbox, confirm license assignment before clearing caches or reinstalling apps.

---

## 11. Service Health and Outages

Not every failure is on the user's laptop. Microsoft publishes tenant-specific cloud service incidents and advisories in **Microsoft 365 admin center > Health > Service health**.
- **Advisory:** Minor degradation or limited user impact.
- **Incident:** Significant service disruption affecting functionality.
- **Triage Rule:** If **one user** fails on desktop but succeeds in OWA/web, troubleshoot the local client. If **multiple users** across offices fail simultaneously on web and desktop, check **Service Health** and corporate ISP/DNS immediately before asking users to clear caches or reset passwords.

---

## 12. L1 vs. L2 Support

| Tier | Typical Responsibilities | Examples in Microsoft 365 |
| :--- | :--- | :--- |
| **Self-Service** | Guided end-user fixes requiring no admin tools | Teams mic/camera permissions, OneDrive Recycle Bin & Version History recovery |
| **L1 (Service Desk)** | Triage, diagnostic questioning, web vs. desktop isolation, cache/profile steps, basic ticket documentation & routing | Teams sign-in cache clear, Outlook Work Offline / OWA test, OneDrive unlink/re-link, initial SharePoint incognito check |
| **L2 (Specialist / Admin)** | Tenant admin centers, Entra Sign-in logs, Exchange Message Trace, SharePoint permission audits, MFA re-registration, Microsoft Support escalation | Shared mailbox Send As delegation, Site User ID mismatch, Conditional Access/MFA lockouts, Service Health major incident escalation |

---

## 13. Incident vs. Service Request

- **Incident:** An unplanned interruption or degradation of an existing IT service (e.g., *"Outlook shows Disconnected and I cannot send email"* or *"Teams crashes when joining meetings"*). Goal: restore normal service quickly within SLA.
- **Service Request:** A planned, standard user request for access, provisioning, or information (e.g., *"Grant me Full Access and Send As to the `finance-ap@` shared mailbox"* or *"Enable external sharing on our project SharePoint site"*). Goal: verify business approval and fulfill safely.

---

## 14. SLA, Priority, Impact, and Urgency

- **Impact:** How widespread the business effect is (`Enterprise`, `Department`, `Individual`).
- **Urgency:** How time-critical the work is (`High`, `Medium`, `Low`).
- **Priority (`Critical`, `High`, `Medium`, `Low`):** Derived from Impact × Urgency. For example, an entire department unable to send email (`Department` + `High`) is higher priority than one user asking how to restore an old file version (`Individual` + `Low`).
- **SLA (Service Level Agreement):** Target time window for response and resolution based on Priority. Overdue tickets breach SLA and must be prioritized or escalated proactively.

---

## 15. Escalation Procedures

Effective escalation saves L2 engineers time and prevents ping-ponging tickets back to L1. Always include:
1. **Scope:** Single user, specific location/VPN, or multiple users?
2. **Exact Error:** Exact text, error code (e.g., `403 Forbidden`, `AADSTS50020`), and timestamp in UTC/local time.
3. **Isolation Result:** Did it work in Web/Incognito (OWA, Teams Web, OneDrive Web) vs. Desktop?
4. **Environment:** OS (`Windows 11`, `macOS`), client version, network (`Office Wi-Fi`, `Home`, `VPN`).
5. **Steps Already Attempted:** What L1 steps were tested and their exact outcomes.

---

## 16. Structured Troubleshooting Methodology

Follow a repeatable 6-step ITIL-aligned troubleshooting loop on every ticket:
1. **Identify & Scope:** Ask clarifying questions; determine if 1 user or many users are affected.
2. **Isolate (Web vs. Client, Account vs. Device):** Test in an Incognito/Private browser (Teams Web / OWA / OneDrive Web) to separate cloud/account issues from local cache/device issues.
3. **Distinguish Facts from Hypotheses:** Separate what you *observed* ("OWA sends mail cleanly") from what you *suspect* ("Desktop Outlook OST or profile may be stale").
4. **Apply Least-Invasive Fix First:** Check toggles, OS permissions, or clear cache before rebuilding profiles or reinstalling apps.
5. **Verify Resolution:** Never close a ticket without confirming with the user that the original workflow succeeds (e.g., test call, test email, file opens).
6. **Document & Escalate Cleanly:** Record clear public updates and structured technical notes in ResolveHub.

---

## Official Microsoft Learning Resources

- [Microsoft 365 Troubleshooting Hub](https://learn.microsoft.com/en-us/troubleshoot/microsoft-365/)
- [Microsoft Teams Troubleshooting](https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-welcome)
- [SharePoint & OneDrive External Sharing Overview](https://learn.microsoft.com/en-us/sharepoint/external-sharing-overview)
- [How to Check Microsoft 365 Service Health](https://learn.microsoft.com/en-us/microsoft-365/enterprise/view-service-health?view=o365-worldwide)
- [Troubleshoot Azure Multi-Factor Authentication Issues](https://learn.microsoft.com/en-us/troubleshoot/entra/entra-id/mfa/troubleshoot-azure-mfa-issue)
- [Fix OneDrive Sync Problems](https://support.microsoft.com/en-us/onedrive/fix-onedrive-sync-problems)
- [Restore Deleted Files from OneDrive](https://support.microsoft.com/en-us/onedrive/restore-your-onedrive-files)
