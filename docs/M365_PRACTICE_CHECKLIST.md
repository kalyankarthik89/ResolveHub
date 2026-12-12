# Microsoft 365 Hands-On Practice Checklist

This checklist separates **Part A** (exercises you can safely run right now on a MacBook Air / Windows laptop using free personal Microsoft accounts and ResolveHub) from **Part B** (enterprise tenant/admin exercises that require an authorized work, school, or sandbox lab tenant).

> **Important:** Do **not** register paid subscriptions, and do **not** modify real organizational production settings while practicing.

---

## Part A: Free Personal-Account & Local MacBook Exercises (No Paid Tenant Needed)

### 1. ResolveHub Knowledge Base & Incident Triage Practice
- [ ] Start ResolveHub locally (`npm run dev`), sign in as a **Support Agent** (e.g., `devon.brooks@resolvehub.demo`), and open **Knowledge Base** (`/knowledge-base`).
- [ ] Filter by each of the 5 platforms (`Microsoft Teams`, `SharePoint`, `Microsoft Outlook`, `Microsoft OneDrive`, `Microsoft 365 & Entra ID`) and filter by Support Level (`Self-Service`, `L1`, `L2`).
- [ ] Open `KB-M365-002` (Teams Mic/Camera) and `KB-M365-014` (OneDrive Recovery), step through the **Initial Diagnostic Checklist**, and compare the **Confirmed Technical Facts** vs. **Possible Causes**.
- [ ] Sign out and sign back in as a **Requester** (e.g., `hannah.abbott@resolvehub.demo`) and verify that **Support Staff Runbook Notes (Internal Only)** are hidden from requester view.
- [ ] Review demo incidents `INC-1018` (Outlook shared mailbox sync) and `INC-1022` (SharePoint 403 Forbidden) in **Incidents**, then match each ticket to the corresponding KB runbook (`KB-M365-010` and `KB-M365-005`).

### 2. macOS Privacy & Peripheral Triage (Microsoft Teams / Browser)
- [ ] On macOS, open **System Settings > Privacy & Security > Microphone**, **Camera**, and **Screen & System Audio Recording** to locate where desktop apps (Microsoft Teams, Edge, Chrome) are granted or denied media permissions.
- [ ] Sign into the free web version of Microsoft Teams (`https://teams.microsoft.com`) or Outlook.com (`https://outlook.live.com`) using a free personal Microsoft account in a **Private/Incognito** browser window.
- [ ] Click the browser address bar site-permissions icon and practice toggling Camera and Microphone permissions between Ask / Allow / Block to observe the resulting error behavior.

### 3. Free Personal OneDrive Web & Recovery Practice
- [ ] Sign in to `https://www.onedrive.com` with a free personal Microsoft account.
- [ ] Create a test folder (`M365-Lab-Test`) and upload a sample `.txt` file.
- [ ] Edit the sample text file twice, then open **... > Version history** on the web to inspect timestamps and restore an earlier version.
- [ ] Delete the test file, open **Recycle bin** in the left navigation pane, and click **Restore** to recover it cleanly.
- [ ] Practice creating a sharing link with **View** vs. **Edit** permissions, then open **Manage access** and revoke the test link.

### 4. Free Outlook.com Web & MFA / Authenticator Practice
- [ ] Sign in to `https://outlook.live.com` with a free personal Microsoft account and send a test email to yourself to observe normal Inbox/Sent Items behavior.
- [ ] Open `https://account.microsoft.com/security` on your personal account and verify you have a backup verification method configured (e.g., Microsoft Authenticator app on iOS/Android) — **never** share screenshots containing secrets, codes, or recovery keys.

### 5. Interview Mock-Call Walkthroughs
- [ ] Practice explaining out loud (in under 2 minutes each):
  - How you isolate an **Outlook send/receive issue** using Outlook on the Web (`outlook.office.com`) before rebuilding a local desktop profile.
  - Why **Full Access** alone does not let a user send emails from a **Shared Mailbox** (needs **Send As** or **Send on Behalf**).
  - How you verify **macOS Microphone/Camera/Screen Recording** permissions for Microsoft Teams.
  - Why an L1 analyst must **never** ask for passwords/MFA codes or disable MFA, and what details to capture before escalating to L2.

---

## Part B: Organization-Specific & Administrator Exercises (Requires Authorized Lab/Enterprise Tenant)

> Only perform these tasks in an authorized sandbox/lab tenant (or read-only walkthroughs in Microsoft Learn documentation) where you have explicit permission.

### 6. Microsoft Entra ID Sign-In Logs & MFA Administration
- [ ] Inspect **Microsoft Entra admin center > Monitoring & health > Sign-in logs** to read `Authentication Details`, `Conditional Access`, and error codes (such as `AADSTS500121` or `AADSTS50020`).
- [ ] Locate **Require re-register multifactor authentication** under **Users > [Test User] > Authentication methods** and understand when L2 uses it after identity verification.

### 7. Microsoft 365 Admin Center — Service Health & Licenses
- [ ] Open **Microsoft 365 admin center > Health > Service health** to distinguish active **Incidents** vs. **Advisories** and inspect service impact timelines.
- [ ] Open **Users > Active users > [Test User] > Licenses and apps** to verify individual service plan toggles (Teams, Exchange Online, SharePoint).

### 8. Exchange Online & SharePoint Admin Triage
- [ ] In **Exchange admin center > Mail flow > Message trace**, trace a test email to distinguish `Delivered`, `Quarantined`, and `Failed` states.
- [ ] In **Exchange admin center > Recipients > Mailboxes > [Shared Mailbox] > Delegation**, review **Read and manage (Full Access)** vs. **Send As** vs. **Send on behalf**.
- [ ] In **SharePoint admin center > Policies > Sharing** and **Active sites > Settings**, observe how tenant-level and site-level external sharing sliders interact.
