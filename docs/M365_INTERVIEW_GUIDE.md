# Microsoft 365 collaboration support interview guide

Describe ResolveHub as a local service-desk lab. You can show a real database write, a role check and a saved diagnostic finding. The user reports, tenant conditions and remediation outcomes in the tickets are simulations.

## Questions and short answers

| Interview question | A practical answer |
| --- | --- |
| 1. What is Microsoft 365? | A collection of productivity and collaboration services. In a support call, first identify the failing task, such as joining a Teams meeting, opening a shared file or sending mail. |
| 2. What is a tenant? | An organization's Microsoft cloud environment. Its accounts, permissions and policies affect which resources a user can reach. |
| 3. Teams desktop loops at sign-in. Where do you start? | Record the account, time, client and error. Try the same account in Teams on the web. If web works, focus on the desktop session and offer web access while investigating. |
| 4. Someone can hear a Teams call but cannot speak. What do you check? | Check mute, the selected input device and OS microphone permission. Confirm the fix with a two-way test call. |
| 5. How would you investigate SharePoint Access Denied? | Verify the exact URL and signed-in account. Ask whether the site opens and only one folder fails. Have an authorized owner check effective access at that folder. |
| 6. What does permission inheritance mean? | A folder or document can receive access from its parent. A unique permission assignment can explain why a user can open a library but cannot open one folder. |
| 7. What if external sharing is blocked? | Confirm the intended recipient and business approval. Ask the site owner or authorized administrator to review site and organization sharing policies. |
| 8. How do you narrow a OneDrive sync problem? | Compare the local file with the web copy, read the sync client's error and check whether one file or the whole library is affected. Preserve unsynced edits before disruptive actions. |
| 9. How do you verify a sync fix? | With permission, use a harmless test file, confirm the change appears on the web, then confirm the client reports successful sync. |
| 10. How are Outlook and Exchange Online related? | Outlook is a client. Exchange Online hosts the mailbox. Comparing the same mailbox in desktop Outlook and Outlook on the web helps isolate a client problem. |
| 11. What if a user can read a shared mailbox but cannot send from it? | Reading the mailbox and sending as its address require different permissions. Capture the delivery error and refer the approved delegation request to the Exchange team. |
| 12. What is Microsoft Entra ID? | The cloud identity service that supports organizational sign-in and access to applications. Identify which account and resource are involved before diagnosing a sign-in failure. |
| 13. How do authentication and authorization differ? | Authentication verifies identity. Authorization determines permitted actions. A person can successfully sign in and still lack permission to edit a SharePoint file. |
| 14. What does MFA add? | Another authentication factor. For a lost phone, follow approved identity recovery and verification procedures. Keep passwords and one-time codes out of tickets and conversations. |
| 15. Why check DNS and connectivity? | DNS resolves a service name to an address. Check whether the name resolves and whether the service is reachable on an approved comparison network. A successful lookup alone cannot confirm application health. |
| 16. What makes a good incident record? | The affected service, user-visible symptom, scope, start time, reproducible steps, exact error and current workaround. Separate observations from suspected causes. |
| 17. What is an SLA? | A service-level agreement defines measurable commitments. ResolveHub calculates a resolution deadline from priority and reports overdue tickets. |
| 18. How do impact and urgency influence priority? | Impact describes who or what is affected. Urgency describes how quickly action is needed. Document both, check the matrix suggestion and record whether you confirmed it. |
| 19. Where does L1 stop and L2 begin? | L1 establishes scope, tries approved low-risk steps and verifies the result. Escalate when the evidence points to a specialist issue or the next action requires additional authority. |
| 20. What belongs in a handoff? | Ticket, affected service, scope, time, diagnostic findings, attempted actions, workaround, blocker and the exact specialist decision needed. |
| 21. When is a resolution verified? | Repeat the original failing task under comparable conditions, record the result and distinguish agent verification from user confirmation. Provide a follow-up path if the issue returns. |
| 22. How do you communicate during an outage? | Acknowledge the business impact, state what is known, give an approved workaround and agree on the next update time. Avoid promising a repair time before the cause is known. |
| 23. How does ResolveHub store evidence? | React sends an authenticated request to Express. The service validates the input and role, then SQLite stores the incident-linked finding and audit event in a transaction. |
| 24. What can you demonstrate about access control? | Compare a requester viewing their own ticket with a support agent editing an assigned ticket. The API enforces ownership and rejects internal triage access for the requester. |
| 25. What does the analytics view measure? | Local incidents and workflow records in a selected date range. After recording one checklist step and one handoff, reopen the dashboard and point to the changed counts. |

For identity terminology, see [Microsoft Learn on authentication, authorization and MFA](https://learn.microsoft.com/en-us/entra/identity-platform/authentication-vs-authorization).

## 90-second demonstration

Start with a fresh, seeded local demo and sign in as Devon Brooks before presenting. For a repeat demonstration, open the existing linked checklist and handoff history.

| Time | Show and say |
| --- | --- |
| 0–15 s | Open Incidents and search SIM-1001. “This simulated Teams ticket describes a desktop sign-in loop after a password change. The web client still works, so the user has a workaround.” |
| 15–30 s | Open Triage. Point to scope, urgency, client and web result. “This evidence helps me prioritize the ticket and narrow the investigation to the desktop client.” |
| 30–50 s | Open Runbooks & Checklist. Show KB-M365-001 and its match reasons. Link it, start the checklist and save one observation. “The next agent can reopen this ticket and see exactly what I checked.” |
| 50–68 s | Open Escalation. Point to findings, blockers and destination. “I can hand L2 the successful web check and the remaining desktop symptom. This handoff stays in the lab.” |
| 68–82 s | Open Resolution. Show a prepared record or describe what you would enter. “My verification step is to repeat desktop sign-in after restart and record who confirmed the result.” |
| 82–90 s | Return to the staff dashboard. “These counts come from saved local records. The tenant evidence and support outcomes are simulated.” |

## Five simulated support conversations

**Teams desktop sign-in**

- User — “I changed my password. Teams keeps asking me to pick an account.”
- L1 — “Can you open Teams on the web using the same work account? Please enter credentials privately.”
- User — “Yes, chats open there.”
- L1 — “You can continue there for now. I’ll record the desktop client and error time. After the approved client steps, we’ll repeat the desktop sign-in and restart test together.”

**SharePoint folder access**

- User — “My project site opens, but the budget folder says Access Denied.”
- L1 — “Does the same folder fail in a private browser window with your work account?”
- User — “Yes. Other folders open.”
- L1 — “I’ll ask the site owner to check your effective access on that folder against the approved membership. Once they respond, we’ll retry the same link.”

**Outlook shared mailbox**

- User — “I can open Accounts Receivable, but a message sent from that address bounced.”
- L1 — “Does the same thing happen in Outlook on the web? Please share the error text without the message contents.”
- User — “Yes. It says I don’t have permission to send.”
- L1 — “I’ll send Exchange support the mailbox address, timestamp and approved delegation request. We’ll verify with a test message from the shared address.”

**OneDrive sync**

- User — “My spreadsheet looks current on my laptop, but my colleague sees yesterday's version.”
- L1 — “Keep your local copy. What does the sync icon say, and which version appears in OneDrive on the web?”
- User — “The web copy is old. The client shows a filename error.”
- L1 — “Let’s preserve the edits and correct the blocked filename. We’ll check the web copy together before treating it as resolved.”

**Entra MFA recovery**

- User — “My old phone is gone and the new phone never receives the prompt.”
- L1 — “Can you use another method already registered to the account? Please keep any codes private.”
- User — “There isn’t another method.”
- L1 — “I’ll start the approved identity verification process and hand the recovery request to the identity team. After recovery, you’ll sign in privately and confirm access.”
