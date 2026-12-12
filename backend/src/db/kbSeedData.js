export const KB_ARTICLES = [
  // 1. Microsoft Teams — Sign-in & Authentication
  {
    articleCode: 'KB-M365-001',
    platform: 'Microsoft Teams',
    title: 'Teams Sign-In Loops and Authentication Failures',
    problemDescription:
      'Users cannot sign in to Microsoft Teams or experience repeated credential prompts, sign-in loops, or blank/white screens during token acquisition.',
    confirmedFacts: [
      'Microsoft Teams authenticates via Microsoft Entra ID using modern authentication tokens and stores session state in local client caches.',
      'Corrupted client cache folders or stale OS-level Work or School account bindings commonly cause recurring sign-in loops.',
    ],
    symptoms: [
      'Teams repeatedly prompts for credentials after entering a valid password and MFA challenge.',
      'Sign-in stalls on a loading spinner or white screen after account selection.',
      'Error messages such as "We couldn\'t sign you in" or "You\'re missing out" appear during launch.',
      'Teams defaults to an unexpected domain-joined or personal Microsoft account.',
    ],
    possibleCauses: [
      'Corrupted local Teams client cache or stale token broker state.',
      'Incorrect system clock or time zone drift interfering with token validation.',
      'Missing or unassigned Microsoft Teams license on the user account.',
      'Cached browser cookies or conflicting Work/School account profiles on the endpoint.',
    ],
    diagnosticQuestions: [
      'Can you sign in to Microsoft Teams on the web (teams.microsoft.com) using a private/incognito browser window?',
      'Does the issue happen on only one device, or across desktop, web, and mobile?',
      'Did the issue begin after a recent password change, macOS/Windows OS upgrade, or device migration?',
      'What exact error text or status code appears on the sign-in screen (without sharing passwords or codes)?',
    ],
    prerequisites: [
      'Active internet connection and synchronized system date, time, and time zone.',
      'Assigned Microsoft 365 subscription containing a Microsoft Teams license.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Isolate Client vs. Account Issue via Web',
        osScope: 'Web Browser (All Platforms)',
        instructions: [
          'Open a private/incognito window in Microsoft Edge or Google Chrome.',
          'Navigate to https://teams.microsoft.com and sign in with your organizational email address.',
          'If web sign-in succeeds, the account and license are healthy and the issue is isolated to the desktop/mobile client.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Verify System Clock and Work Account Binding',
        osScope: 'Windows',
        instructions: [
          'Open Windows Settings > Time & language > Date & time and ensure "Set time automatically" is enabled.',
          'Open Windows Settings > Accounts > Access work or school and confirm your organizational account is listed cleanly without duplicate stale entries.',
          'Completely quit Microsoft Teams from the system tray (right-click Teams icon > Quit) and relaunch.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Clear New Teams Client Cache',
        osScope: 'Windows',
        instructions: [
          'Right-click the Teams icon in the taskbar/system tray and choose Quit.',
          'Open Settings > Apps > Installed apps, search for "Microsoft Teams", select Advanced options, and click Reset (or clear %LocalAppData%\\Packages\\MSTeams_8wekyb3d8bbwe\\LocalCache\\Microsoft\\MSTeams).',
          'Relaunch Microsoft Teams and sign in again.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Clear Teams Cache and Keychain Entries',
        osScope: 'macOS',
        instructions: [
          'Quit Microsoft Teams completely (Command + Q).',
          'In Finder, press Command + Shift + G, open ~/Library/Group Containers/UBF8T346G9.com.microsoft.teams and ~/Library/Containers/com.microsoft.teams2/Data/Library/Application Support/Microsoft/MSTeams, and move cached Temporary/Cache folders to Trash if instructed by support.',
          'Ensure macOS Date & Time is set automatically in System Settings > General > Date & Time, then reopen Teams.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Refresh Mobile App Session',
        osScope: 'Mobile (iOS / Android)',
        instructions: [
          'Sign out of Teams Mobile, force-close the app, and confirm the Teams app and OS are updated via App Store or Google Play.',
          'Verify Microsoft Authenticator or Company Portal (if managed) is installed and updated, then sign back in.',
        ],
      },
    ],
    expectedOutcome:
      'Microsoft Teams completes Microsoft Entra ID authentication cleanly and loads chats, teams, and calendar tabs without repeated credential prompts.',
    resolutionVerification:
      'Confirm the user reaches the Teams main workspace, sees recent messages and calendar events, and can close and reopen the app without a sign-in loop.',
    escalationConditions: [
      'Web sign-in in an incognito browser also fails with an AADSTS error code or Conditional Access block.',
      'User lacks an active Microsoft Teams license in the tenant.',
      'Clearing client cache and re-adding the account does not stop the sign-in loop.',
    ],
    supportLevel: 'L1',
    requiredPermissions: 'Standard User (local cache reset); L1/L2 Admin (license & sign-in log inspection)',
    applicableClients: ['Windows', 'macOS', 'Web Browser', 'Mobile (iOS / Android)'],
    officialReferences: [
      {
        title: 'Resolve sign-in errors in Microsoft Teams',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-sign-in/resolve-sign-in-errors',
      },
      {
        title: 'Clear the Teams client cache',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-administration/clear-teams-cache',
      },
      {
        title: 'Teams doesn\'t load / sign-in loop',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-sign-in/sign-in-loop',
      },
      {
        title: 'Can\'t sign in to Teams for Mac after macOS upgrade',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-on-mac/teams-sign-in-issues-after-os-upgrade',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Inspect Entra ID Sign-In Logs & License Assignment',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'In Microsoft 365 admin center > Users > Active users, confirm the user has an active Microsoft Teams service plan enabled.',
          'In Microsoft Entra admin center > Monitoring & health > Sign-in logs, filter by the user and Application "Microsoft Teams" to check for Conditional Access blocks, error codes, or token failures.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Check Teams Admin Self-Help Diagnostics',
        requiredRole: 'Administrator',
        instructions: [
          'Run the Microsoft 365 admin center Teams sign-in diagnostic if user provisioning or license sync appears stalled.',
          'Verify no active Microsoft Teams service incident is listed under Health > Service health.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 Identity / Entra ID Operations with timestamp, correlation ID from Entra Sign-in Logs, client OS version, and whether incognito web sign-in succeeded.',
    requesterVisible: 1,
  },

  // 2. Microsoft Teams — Microphone and Camera Issues
  {
    articleCode: 'KB-M365-002',
    platform: 'Microsoft Teams',
    title: 'Microphone and Camera Not Working During Teams Meetings',
    problemDescription:
      'Participants cannot be heard or seen in Microsoft Teams calls/meetings due to muted devices, wrong audio/video device selection, or operating-system privacy blocks.',
    confirmedFacts: [
      'Both Windows and macOS enforce OS-level microphone and camera permissions independently of Teams in-app device settings.',
      'Only one desktop application can hold exclusive control of certain USB webcams or Bluetooth headsets at a time.',
    ],
    symptoms: [
      'Other attendees cannot hear the user even though the Teams mic icon appears unmuted.',
      'Camera preview is black or displays "No camera found" / "Your camera isn\'t working".',
      'Audio plays through the wrong speaker or headset profile.',
    ],
    possibleCauses: [
      'Incorrect microphone, speaker, or camera selected in Teams Device Settings.',
      'Operating system or browser permission denied for camera or microphone access.',
      'Physical mute switch on headset cable, laptop keyboard hotkey, or webcam privacy shutter closed.',
      'Another conferencing app (Zoom, Webex, browser tab) holding exclusive access to the camera or mic.',
    ],
    diagnosticQuestions: [
      'Does the microphone or camera work in another app (e.g., Windows Voice Recorder, macOS Photo Booth, or a Teams test call)?',
      'Are you using built-in laptop hardware, a USB dock/headset, or Bluetooth audio?',
      'Are you joining from the Teams desktop app, a web browser, or a mobile device?',
    ],
    prerequisites: [
      'Audio/video peripheral securely connected and powered on.',
      'No hardware privacy shutter or physical inline mute engaged.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Verify In-App Devices and Make a Test Call',
        osScope: 'Windows & macOS (Teams Desktop)',
        instructions: [
          'In Teams, open Settings (three dots menu) > Settings > Devices.',
          'Select the intended Speaker, Microphone, and Camera from the dropdowns.',
          'Click "Make a test call" to verify playback and microphone recording without disrupting a live meeting.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Check Privacy Permissions',
        osScope: 'Windows',
        instructions: [
          'Open Windows Settings > Privacy & security > Microphone and confirm "Microphone access" and "Let apps access your microphone" are On, including desktop apps.',
          'Open Windows Settings > Privacy & security > Camera and ensure camera access is enabled for Microsoft Teams.',
          'Close other video apps that may lock the webcam, then toggle the camera off and back on in Teams.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Check Privacy Permissions and Audio Input',
        osScope: 'macOS',
        instructions: [
          'Open System Settings > Privacy & Security > Microphone and confirm Microsoft Teams is toggled On.',
          'Open System Settings > Privacy & Security > Camera and confirm Microsoft Teams is toggled On (restart Teams after enabling).',
          'Open System Settings > Sound > Input and verify the input level meter reacts when speaking.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Allow Site Permissions in Browser',
        osScope: 'Web Browser (Edge / Chrome)',
        instructions: [
          'Click the lock/site-settings icon next to teams.microsoft.com in the browser address bar.',
          'Set Camera and Microphone to Allow, then refresh the browser tab and rejoin the meeting.',
        ],
      },
      {
        stepNumber: 5,
        title: 'Verify Mobile App Permissions',
        osScope: 'Mobile (iOS / Android)',
        instructions: [
          'Open device Settings > Microsoft Teams (or App Permissions) and allow Microphone and Camera access.',
          'Confirm Bluetooth audio routing inside the meeting audio menu (Speaker vs. Phone vs. Headset).',
        ],
      },
    ],
    expectedOutcome:
      'Microphone input meter responds cleanly, camera preview displays clearly, and test call playback confirms two-way audio.',
    resolutionVerification:
      'Confirm via Teams "Make a test call" or live meeting participant feedback that audio and video transmit clearly without echo or dropouts.',
    escalationConditions: [
      'Device is missing from Windows Device Manager or macOS System Information across multiple USB ports.',
      'Hardware driver failure persists across all apps on a corporate-managed laptop.',
      'Multiple users in a specific conference room or subnet experience media device failures.',
    ],
    supportLevel: 'Self-Service',
    requiredPermissions: 'Standard User (in-app and OS privacy permissions); Local IT only if driver reinstall is restricted',
    applicableClients: ['Windows', 'macOS', 'Web Browser', 'Mobile (iOS / Android)'],
    officialReferences: [
      {
        title: 'Audio issues when using Teams on macOS',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-on-mac/teams-audio-issue-mac',
      },
      {
        title: 'New Teams desktop app fails to render video',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/meetings/new-teams-desktop-app-fail-render-video',
      },
      {
        title: 'Teams troubleshooting documentation',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-welcome',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Review Teams Call Analytics Media Telemetry',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'In Microsoft Teams admin center > Users > Manage users > [User] > Meetings & calls, inspect the affected session.',
          'Check whether the audio/video device driver reported mute state, packet loss, or hardware initialization errors.',
        ],
      },
    ],
    internalEscalationNote:
      'If hardware fails in Windows Device Manager or macOS System Report, escalate to Desktop / Endpoint Support for driver update or peripheral replacement.',
    requesterVisible: 1,
  },

  // 3. Microsoft Teams — Unable to Join Meetings
  {
    articleCode: 'KB-M365-003',
    platform: 'Microsoft Teams',
    title: 'Unable to Join Microsoft Teams Meetings',
    problemDescription:
      'Users experience failed meeting joins, infinite lobby waiting, missing Join buttons, or immediate disconnects when joining internal or external Teams meetings.',
    confirmedFacts: [
      'Teams meetings require HTTPS connectivity and real-time media transport; restrictive proxies, expired links, or organizer lobby/external policies can block entry.',
      'Joining via the Teams web client in Edge or Chrome isolates desktop client issues from meeting policy or network blocks.',
    ],
    symptoms: [
      'Clicking the meeting link opens a browser page that fails to launch the Teams app or hangs on "Connecting...".',
      'User remains stuck in the virtual lobby indefinitely.',
      'Error states "Sorry, we couldn\'t connect you", "Meetings are unavailable", or external join is blocked.',
    ],
    possibleCauses: [
      'Outdated Teams desktop client or corrupted client cache.',
      'VPN split-tunneling or restrictive firewall/proxy blocking Teams media traffic.',
      'Organizer meeting options restricting lobby bypass or anonymous/external participants.',
      'Joining with a mismatched account (e.g., personal account instead of invited work account).',
    ],
    diagnosticQuestions: [
      'Are you joining an internal company meeting or a meeting hosted by an external organization?',
      'Can you join the same meeting using Microsoft Teams on the web in a private/incognito browser?',
      'Are other attendees able to join the meeting right now?',
      'Are you currently connected to a corporate VPN or restricted guest Wi-Fi?',
    ],
    prerequisites: [
      'Valid meeting URL or Meeting ID + Passcode.',
      'Stable network connection with HTTPS access to Microsoft 365 endpoints.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Test Immediate Fallback via Web Client',
        osScope: 'Web Browser (Edge / Chrome)',
        instructions: [
          'Copy the "Join the meeting now" hyperlink from the Outlook/Teams calendar invite.',
          'Paste it into a private/incognito Edge or Chrome window and select "Continue on this browser".',
          'Sign in with the invited work email (or enter your name if guest join is permitted).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Verify Signed-In Account and Update Desktop Client',
        osScope: 'Windows & macOS',
        instructions: [
          'Check your profile avatar in the top-right corner of Teams to confirm you are signed in with the same account that received the invitation.',
          'Check for updates under Settings (...) > Settings > About Teams, then restart the app.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Isolate Network / VPN Bottlenecks',
        osScope: 'Windows & macOS',
        instructions: [
          'If on a corporate VPN that routes all traffic through an overloaded gateway and policy permits, test joining from your direct corporate/home connection or verify network quality.',
          'On mobile, briefly switch between Wi-Fi and cellular data to check if local Wi-Fi blocks meeting ports.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Coordinate with Meeting Organizer for Lobby/Policy Blocks',
        osScope: 'All Platforms',
        instructions: [
          'If stuck in the lobby, message the organizer via Teams chat or email to admit you or verify the meeting has started.',
          'If external participants cannot join, ask the organizer to check Meeting Options ("Who can bypass the lobby?") or use an invited work/guest account.',
        ],
      },
    ],
    expectedOutcome:
      'User connects to the Teams meeting stage with active audio, roster visibility, and chat access.',
    resolutionVerification:
      'Confirm the meeting roster displays the user as Connected and audio/chat functions operate normally for at least 1–2 minutes.',
    escalationConditions: [
      'Multiple users cannot join any Teams meeting or see "Meetings are unavailable" (possible tenant policy or service outage).',
      'External federation/anonymous join is blocked across the tenant when business-required.',
      'User cannot join on both desktop and incognito web client on multiple networks.',
    ],
    supportLevel: 'L1',
    requiredPermissions: 'Standard User (client/web join); Teams Administrator (meeting policies and external access)',
    applicableClients: ['Windows', 'macOS', 'Web Browser', 'Mobile (iOS / Android)'],
    officialReferences: [
      {
        title: 'External participants are blocked from joining meetings',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/meetings/external-participants-join-meeting-blocked',
      },
      {
        title: 'Meetings are unavailable in Microsoft Teams',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-conferencing/teams-meetings-not-available',
      },
      {
        title: 'Use Call Analytics to troubleshoot poor call quality',
        url: 'https://learn.microsoft.com/en-us/microsoftteams/use-call-analytics-to-troubleshoot-poor-call-quality',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Check Teams Meeting Policies & External Access',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'In Teams admin center > Meetings > Meeting settings and Meeting policies, verify whether anonymous users or external participants are permitted for the organizer\'s policy.',
          'Inspect Call Analytics for failed session setup codes and network/VPN subnet indicators.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 Teams Collaboration / Network Engineering if failures correlate with a specific VPN concentrator, proxy, or tenant-wide meeting policy.',
    requesterVisible: 1,
  },

  // 4. Microsoft Teams — Screen Sharing & Collaboration
  {
    articleCode: 'KB-M365-004',
    platform: 'Microsoft Teams',
    title: 'Screen-Sharing Failures, Black Screens, and Collaboration Blocks',
    problemDescription:
      'Presenters cannot share their screen or window, viewers see a black screen, "Give Control" does not work, or meeting participants cannot share files in chat.',
    confirmedFacts: [
      'macOS requires explicit Screen Recording OS permission for the Microsoft Teams app before desktop or window sharing is permitted.',
      'Meeting role (Presenter vs. Attendee) and Teams Meeting Policies control who can share screens and request/give control.',
    ],
    symptoms: [
      'Share button is grayed out or shows "Only meeting organizers and presenters can share".',
      'Shared screen appears completely black or frozen to remote attendees.',
      'Request Control / Give Control option is unavailable during screen sharing.',
      'Participants cannot upload files inside a large group or meeting chat.',
    ],
    possibleCauses: [
      'macOS Screen Recording permission not granted to Microsoft Teams.',
      'User joined the meeting in the Attendee role rather than Presenter.',
      'Browser limitations or GPU hardware acceleration conflicts on multi-monitor/4K setups.',
      'External or anonymous participant restrictions on "Give Control" or large chat file sharing.',
    ],
    diagnosticQuestions: [
      'Is the Share button disabled/grayed out, or does sharing start with a black/frozen image?',
      'Which OS and client are you using (Windows desktop, macOS desktop, or Web browser)?',
      'What is your meeting role (Organizer, Presenter, or Attendee)?',
    ],
    prerequisites: [
      'Presenter permission in the active meeting.',
      'Supported browser (latest Microsoft Edge or Google Chrome) if sharing from the web.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Verify Presenter Role in Meeting',
        osScope: 'All Platforms',
        instructions: [
          'If the Share icon is disabled, ask the meeting organizer to open Participants, select the three dots next to your name, and choose "Make a presenter".',
        ],
      },
      {
        stepNumber: 2,
        title: 'Grant Screen Recording Permission',
        osScope: 'macOS',
        instructions: [
          'Open System Settings > Privacy & Security > Screen & System Audio Recording.',
          'Enable the toggle for Microsoft Teams (or Microsoft Teams (work or school)).',
          'Quit and reopen Microsoft Teams so the macOS permission takes effect.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Resolve Black Screen / Multi-Monitor Display Lag',
        osScope: 'Windows',
        instructions: [
          'Try sharing a specific application window instead of the entire 4K/ultrawide monitor.',
          'Disconnect/reconnect secondary monitors or match display scaling if a docked laptop exhibits rendering lag.',
          'Test sharing from Microsoft Edge or Chrome if the desktop client continues rendering a black screen.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Troubleshoot Give Control & File Sharing in Chat',
        osScope: 'Windows, macOS & Web Browser',
        instructions: [
          'Ensure both participants are using the Teams desktop app for "Give Control" (control sharing is restricted in web/external scenarios per Microsoft policy).',
          'If file upload fails in a large meeting chat, share the file via OneDrive or SharePoint link directly in chat.',
        ],
      },
    ],
    expectedOutcome:
      'Presenter shares the selected screen or window smoothly and attendees see live updates without black frames.',
    resolutionVerification:
      'Confirm at least one meeting attendee verifies visible screen content and cursor movement.',
    escalationConditions: [
      'Presenter role is assigned and OS permissions are enabled, yet screen sharing fails across all meetings.',
      'Screen sharing is disabled organization-wide due to Teams Meeting Policy settings.',
    ],
    supportLevel: 'L1',
    requiredPermissions: 'Meeting Presenter + OS Screen Recording permission (macOS)',
    applicableClients: ['Windows', 'macOS', 'Web Browser'],
    officialReferences: [
      {
        title: 'Give Control doesn\'t work when sharing screen',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-conferencing/give-control-doesnt-work-sharescreen',
      },
      {
        title: 'Teams is slow during video meetings on laptops docked to 4K/HDR monitors',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-conferencing/teams-slow-video-meetings-laptops-4k',
      },
      {
        title: 'Can\'t share files in a large group chat or meeting chat',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/files/cannot-share-files-in-large-chat',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Check Teams Meeting Policy Screen Sharing Mode',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'In Teams admin center > Meetings > Meeting policies, verify "Screen sharing mode" is not set to "Disabled" and check "Allow an external participant to give or request control" if external collaboration is required.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 Teams Administration if policy adjustments or endpoint MDM Screen Recording privacy profile approvals are required.',
    requesterVisible: 1,
  },

  // 5. SharePoint — Access Denied Opening Documents
  {
    articleCode: 'KB-M365-005',
    platform: 'SharePoint',
    title: 'Access Denied or "You Need Permission" When Opening SharePoint Documents',
    problemDescription:
      'Users receive "Access Denied", "You need permission to access this site", or "403 Forbidden" when attempting to open a SharePoint document or folder link.',
    confirmedFacts: [
      'SharePoint Online evaluates access against the currently signed-in Microsoft 365 browser/Office session and the item\'s specific permission list.',
      'Multiple signed-in Microsoft accounts in the same browser frequently cause SharePoint to check permissions against the wrong account.',
    ],
    symptoms: [
      'Browser displays "Access Denied" or "Sorry, you don\'t have access to this page".',
      'Word, Excel, or PowerPoint desktop app prompts for credentials or fails to open a cloud link.',
      'Error "403 Forbidden" appears when opening a shared SharePoint/OneDrive URL.',
    ],
    possibleCauses: [
      'User is signed into the browser or Office app with a different Microsoft account (e.g., personal Outlook.com account or secondary tenant).',
      'The user has not been granted Read/Edit permissions on that specific site, library, or document with broken inheritance.',
      'Site User ID mismatch occurred after an account was recreated or renamed.',
      'Conditional Access or organizational device/location policy blocks access.',
    ],
    diagnosticQuestions: [
      'Does the error happen in a private/incognito browser window when signing in with only your corporate account?',
      'Can other members of your team open the exact same document link?',
      'Was your user account recently created, renamed, or recreated?',
    ],
    prerequisites: [
      'Valid SharePoint document/site URL.',
      'Confirmed corporate Microsoft 365 account credentials.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Eliminate Account Mismatch in Browser',
        osScope: 'Web Browser (All Platforms)',
        instructions: [
          'Open a private/incognito browser window (or a dedicated work browser profile).',
          'Paste the SharePoint document link and sign in strictly with your work Microsoft 365 email.',
          'Compare whether the document opens when other Microsoft sessions are excluded.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Check Signed-In Account in Office Desktop Apps',
        osScope: 'Windows & macOS',
        instructions: [
          'If opening from Word/Excel desktop fails, open the app > File > Account (Windows) or Word/Excel menu > Sign In/Account (macOS) and verify the active connected account matches your corporate tenant.',
          'Test opening the file in "Open in Browser" (Word/Excel for the web) first.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Submit Access Request to Site Owner',
        osScope: 'Web Browser',
        instructions: [
          'If the "You need permission" prompt includes a "Request access" box, enter a brief business justification and submit it to the Site Owner.',
          'If access requests are disabled, contact the document owner or file a ResolveHub access ticket with the exact SharePoint URL.',
        ],
      },
    ],
    expectedOutcome:
      'User opens the SharePoint document cleanly in browser or Office desktop app using the authorized corporate account.',
    resolutionVerification:
      'Confirm the document loads without "Access Denied" or "403 Forbidden" and displays expected Read or Edit capabilities.',
    escalationConditions: [
      'Site Owner confirms the user has permissions, yet "Access Denied" persists in an incognito browser (possible Site User ID mismatch).',
      'Error indicates "Access Denied due to organizational policies" or Conditional Access block.',
    ],
    supportLevel: 'L1',
    requiredPermissions: 'Standard User (incognito & account check); Site Owner / SharePoint Admin (Check User Access)',
    applicableClients: ['Web Browser', 'Windows', 'macOS'],
    officialReferences: [
      {
        title: '"Access Denied" or permission errors in SharePoint Online or OneDrive',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/administration/access-denied-or-need-permission-error-sharepoint-online-or-onedrive-for-business',
      },
      {
        title: 'Error 403 Forbidden in OneDrive or SharePoint',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/sharing-and-permissions/error-403-forbidden',
      },
      {
        title: 'Fix site user ID mismatch in SharePoint or OneDrive',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/sharing-and-permissions/fix-site-user-id-mismatch',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Run Check User Access Diagnostic',
        requiredRole: 'Administrator',
        instructions: [
          'In Microsoft 365 admin center > Support / Diagnostics (or SharePoint Site Permissions > Check Permissions), run the "Check User Access" diagnostic against the affected user UPN and exact SharePoint URL.',
          'Check for Site User ID mismatch (UserInfo list PUID discrepancy) or Microsoft Entra group membership sync lag.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 SharePoint Administration if Check User Access reports a Site User ID mismatch or Conditional Access location/device restriction.',
    requesterVisible: 1,
  },

  // 6. SharePoint — Site & Document Library Permission Problems
  {
    articleCode: 'KB-M365-006',
    platform: 'SharePoint',
    title: 'SharePoint Site and Document-Library Permission Inheritance Issues',
    problemDescription:
      'Users have access to a SharePoint site or parent folder but receive errors on specific document libraries or subfolders, or group changes fail to grant expected access.',
    confirmedFacts: [
      'SharePoint libraries, folders, and individual files can have unique permissions ("broken inheritance") that stop inheriting changes from the parent site.',
      'The "Limited-access user permission lockdown mode" site collection feature blocks users with item-level-only access from browsing parent folders or libraries.',
    ],
    symptoms: [
      'User belongs to the site Members group or security group, yet cannot view a specific library or folder.',
      'Shared folder link returns "Access Denied" even though the recipient was shared a subfolder inside.',
      'Permission changes to an Entra ID security group do not immediately reflect in SharePoint.',
    ],
    possibleCauses: [
      'Unique permissions configured at the document library or folder level excluding the user or group.',
      'Limited-access user permission lockdown mode enabled on the site collection.',
      'User was granted access via a security group whose token has not refreshed in the active session.',
    ],
    diagnosticQuestions: [
      'Can the user open the top-level SharePoint site home page, or only certain folders fail?',
      'Was the user added directly, via a Microsoft 365 Group, or via a security group?',
      'Does signing out and signing back in (to refresh security group claims) resolve access?',
    ],
    prerequisites: [
      'Exact URL of the SharePoint site and affected document library or folder.',
      'Site Owner or SharePoint Administrator review for permission inspection.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Refresh Session Claims After Group Addition',
        osScope: 'Web Browser (Windows & macOS)',
        instructions: [
          'Sign out completely of Microsoft 365 in the browser, close all browser windows, and sign back in using an incognito/new session.',
          'Wait 15–30 minutes after a recent group membership update before re-testing.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Verify Access Scope via Site Owner',
        osScope: 'Web Browser',
        instructions: [
          'Ask the Site Owner to verify whether the library or folder uses unique permissions (Library Settings > Permissions for this document library).',
          'If only a single folder was shared while parent lockdown mode is active, ask the Site Owner to verify appropriate folder/library permissions or share the direct file link.',
        ],
      },
    ],
    expectedOutcome:
      'Permission inheritance or explicit library/folder permissions are aligned so authorized users view and edit permitted content.',
    resolutionVerification:
      'Confirm the user can navigate to the target library/folder and perform their authorized role (Read or Edit) without errors.',
    escalationConditions: [
      'Site Owner cannot see or modify permissions on a restricted library.',
      'Limited-access user permission lockdown mode or tenant sensitivity policies block collaboration.',
    ],
    supportLevel: 'L2',
    requiredPermissions: 'Site Owner (Library Permissions / Check Permissions) or SharePoint Administrator',
    applicableClients: ['Web Browser', 'Windows', 'macOS'],
    officialReferences: [
      {
        title: 'Access Denied error when accessing a shared folder',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/sharing-and-permissions/access-denied-shared-folder',
      },
      {
        title: 'Use diagnostics to troubleshoot issues in SharePoint Online and OneDrive',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/diagnostics/sharepoint-and-onedrive-diagnostics',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Audit Unique Permissions & Site Collection Features',
        requiredRole: 'Administrator',
        instructions: [
          'Check Library Settings > Permissions for this document library to identify broken inheritance ("This library has unique permissions").',
          'Use "Check Permissions" in SharePoint site permissions for the affected user to verify effective group memberships.',
          'Review Site Collection Features for "Limited-access user permission lockdown mode" if shared folder links fail for external/limited-access users.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to SharePoint Site Owner for business approval before modifying broken inheritance; escalate to L2 SharePoint Admin for site collection feature changes.',
    requesterVisible: 1,
  },

  // 7. SharePoint — External File-Sharing Issues
  {
    articleCode: 'KB-M365-007',
    platform: 'SharePoint',
    title: 'SharePoint External File-Sharing Errors and Guest Access Failures',
    problemDescription:
      'Users cannot share SharePoint files externally (options grayed out or blocked by policy), or external guests receive errors when accepting sharing invitations.',
    confirmedFacts: [
      'External sharing requires BOTH organization-level (tenant) AND site-level sharing settings to permit external sharing; the more restrictive setting wins.',
      'External guests must accept a sharing invitation using the exact email address the invitation was sent to, unless otherwise permitted.',
    ],
    symptoms: [
      '"Anyone with the link" or "Specific people (external)" option is disabled or grayed out in the Share dialog.',
      'Error message: "Your organization policies do not allow you to share with these users".',
      'External guest clicks the invite link and receives "User is not found in the directory" or invitation acceptance error.',
    ],
    possibleCauses: [
      'External sharing is disabled or restricted at the SharePoint site level or tenant level.',
      'Domain allow/block list restricts sharing with the recipient\'s email domain.',
      'External guest signed in with an alias or personal account instead of the invited email address.',
    ],
    diagnosticQuestions: [
      'Are you trying to share a link with "Anyone" or with a specific external guest email?',
      'Which SharePoint site is the document stored in, and is external sharing enabled for that site?',
      'Did the external guest open the link using the exact email address shown in the invitation?',
    ],
    prerequisites: [
      'Document owner or Member sharing rights on the library.',
      'Business justification if requesting an external sharing policy exception.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Select Permitted Sharing Scope',
        osScope: 'Web Browser (Windows & macOS)',
        instructions: [
          'In the SharePoint Share dialog, click the link settings gear/dropdown and check whether "People you choose" (Specific people) is available even when "Anyone" is grayed out.',
          'Enter the external recipient\'s primary corporate email address rather than an alias.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Guide External Guest to Accept with Invited Account',
        osScope: 'Web Browser (Guest User)',
        instructions: [
          'Advise the external guest to open the invitation link in a private/incognito browser window.',
          'Have them authenticate or enter the verification code using the exact email address to which the invitation was sent.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Request Policy Review for Restricted Sites',
        osScope: 'All Platforms',
        instructions: [
          'If external sharing is completely blocked on the site, submit a ResolveHub service request naming the SharePoint site URL and external partner domain for Site Owner/Admin review.',
        ],
      },
    ],
    expectedOutcome:
      'Authorized internal users generate compliant external sharing links and invited guests authenticate cleanly.',
    resolutionVerification:
      'Confirm the sharing link is sent and the external recipient opens the shared document in an incognito browser session.',
    escalationConditions: [
      'Site-level external sharing needs to be enabled for an approved partner project.',
      'Guest account exists in Microsoft Entra ID in a conflicting or stale B2B state.',
    ],
    supportLevel: 'L2',
    requiredPermissions: 'Site Owner (sharing policy request); SharePoint Administrator (tenant/site external sharing policies)',
    applicableClients: ['Web Browser', 'Windows', 'macOS'],
    officialReferences: [
      {
        title: 'Overview of external sharing in SharePoint and OneDrive in Microsoft 365',
        url: 'https://learn.microsoft.com/en-us/sharepoint/external-sharing-overview',
      },
      {
        title: 'Error when external user accepts an invitation by using another account',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/sharing-and-permissions/error-when-external-user-accepts-an-invitation-by-using-another-account',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Verify Tenant & Site External Sharing Levels',
        requiredRole: 'Administrator',
        instructions: [
          'In SharePoint admin center > Policies > Sharing, review the tenant-wide SharePoint/OneDrive slider and domain restrictions.',
          'In SharePoint admin center > Sites > Active sites > [Site] > Settings > External file sharing, verify the site-level sharing configuration.',
          'If a guest redeemed an invite under a mismatched account, inspect Microsoft Entra ID > Users for duplicate/stale guest entries.',
        ],
      },
    ],
    internalEscalationNote:
      'Never relax tenant-wide external sharing settings without documented security/owner approval; escalate site-level policy exceptions to L2 SharePoint Admin.',
    requesterVisible: 1,
  },

  // 8. Microsoft Outlook — Not Sending or Receiving Email
  {
    articleCode: 'KB-M365-008',
    platform: 'Microsoft Outlook',
    title: 'Outlook Not Sending or Receiving Email',
    problemDescription:
      'Emails remain stuck in the Outbox, fail with "The operation failed" or HTTP send/receive errors, or new incoming messages do not arrive in Outlook.',
    confirmedFacts: [
      'Outlook on the Web (outlook.office.com) bypasses local desktop OST/profile caches and confirms immediately whether Exchange Online mail flow is operational.',
      'Work Offline mode, oversized attachments, or deferred delivery rules commonly trap messages in the Outlook desktop Outbox.',
    ],
    symptoms: [
      'Composed emails sit in the Outbox folder and are not delivered.',
      'Outlook displays "Send/Receive error", "The operation failed", or HTTP 404/500 send-receive errors.',
      'Incoming mail appears on mobile or Outlook on the Web, but not in desktop Outlook.',
    ],
    possibleCauses: [
      'Outlook toggled to "Work Offline" mode.',
      'Oversized attachment exceeding Exchange Online message size limits.',
      'Corrupted Outlook profile or local OST data cache.',
      'Recipient address rejection / Non-Delivery Report (NDR) or mailbox storage quota full.',
    ],
    diagnosticQuestions: [
      'Can you send and receive a test email using Outlook on the Web (outlook.office.com)?',
      'Does the Outlook status bar say "Connected to: Microsoft Exchange", "Working Offline", or "Disconnected"?',
      'Are messages stuck in the Outbox, or do you receive a bounce-back Non-Delivery Report (NDR)?',
    ],
    prerequisites: [
      'Active internet connection.',
      'Available mailbox storage quota (not exceeding mailbox limit).',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Test Mail Flow on Outlook on the Web',
        osScope: 'Web Browser (All Platforms)',
        instructions: [
          'Sign in to https://outlook.office.com and check Inbox, Sent Items, Junk Email, and Focused/Other tabs.',
          'Send a small plain-text test email to yourself to verify cloud mailbox send/receive works.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Verify Online Status and Clear Stuck Outbox Items',
        osScope: 'Windows (Classic & New Outlook)',
        instructions: [
          'In Classic Outlook, open the Send/Receive tab and ensure "Work Offline" is NOT highlighted.',
          'Click "Send/Receive All Folders" and check the bottom-right status bar.',
          'If a message with a large attachment is stuck in Outbox, temporarily enable Work Offline, move the message from Outbox to Drafts, reduce or link the attachment via OneDrive, then disable Work Offline and resend.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Verify Connection and Sync on macOS',
        osScope: 'macOS (Outlook for Mac)',
        instructions: [
          'In Outlook for Mac, select Outlook menu > Work Offline and ensure it is unchecked.',
          'Check the Outbox/Drafts folder for oversized attachments and restart Outlook.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Check Mobile Sync & Storage',
        osScope: 'Mobile (iOS / Android)',
        instructions: [
          'Open Outlook Mobile > Settings > Accounts and confirm the account shows Connected without an exclamation mark.',
          'Pull down on the Inbox to force manual refresh and check available phone storage.',
        ],
      },
    ],
    expectedOutcome:
      'Outbox clears, test email sends immediately, and new messages arrive in Inbox across web and desktop clients.',
    resolutionVerification:
      'Confirm a test email sent from the affected client appears in Sent Items and arrives in the recipient Inbox within 1–2 minutes.',
    escalationConditions: [
      'Send/receive also fails in Outlook on the Web.',
      'User receives an Exchange NDR bounce code (e.g., 5.x.x or 4.x.x) across multiple recipients.',
      'Creating a new Outlook profile does not restore desktop send/receive.',
    ],
    supportLevel: 'L1',
    requiredPermissions: 'Standard User (OWA test & Work Offline toggle); Exchange Admin (Message Trace & NDR analysis)',
    applicableClients: ['Windows', 'macOS', 'Web Browser', 'Mobile (iOS / Android)'],
    officialReferences: [
      {
        title: '"The operation failed" when sending emails in Outlook',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/outlook/profiles-and-accounts/operation-failed-send-email-outlook',
      },
      {
        title: 'Outlook send/receive errors (HTTP 0, HTTP 404, HTTP 500)',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/outlook/connectivity/outlook-send-receive-errors-http-0-http-404-http-500',
      },
      {
        title: 'Email non-delivery reports (NDRs) and SMTP errors in Exchange Online',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/exchange/email-delivery/ndr/non-delivery-reports-in-exchange-online',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Run Exchange Online Message Trace & Mailbox Quota Check',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'In Exchange admin center > Mail flow > Message trace, run a trace for the sender/recipient over the last 48 hours to determine whether messages were delivered, quarantined, failed, or never reached Exchange Online.',
          'Verify mailbox storage usage in Exchange admin center > Recipients > Mailboxes.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 Messaging / Exchange Online Administration with Message Trace ID, exact NDR text, and whether OWA send/receive succeeded.',
    requesterVisible: 1,
  },

  // 9. Microsoft Outlook — Mailbox Synchronization and Connectivity
  {
    articleCode: 'KB-M365-009',
    platform: 'Microsoft Outlook',
    title: 'Outlook Mailbox Synchronization and Exchange Connectivity Problems',
    problemDescription:
      'Outlook desktop shows "Disconnected", "Trying to connect...", or "Need Password" in the status bar, or folders stop synchronizing recent emails.',
    confirmedFacts: [
      'Exchange Online requires Modern Authentication (OAuth 2.0) and MAPI over HTTP / AutoDiscover connectivity.',
      'The Outlook Connection Status dialog (Ctrl + right-click tray icon on Windows) reveals live server endpoint, authentication method, and connection state.',
    ],
    symptoms: [
      'Outlook bottom status bar displays "Disconnected" or "Trying to connect...".',
      'Recent emails visible in Outlook on the Web are missing from local Outlook folders.',
      'Outlook repeatedly prompts for authentication after enabling Modern Authentication.',
    ],
    possibleCauses: [
      'Cached Exchange Mode OST file corruption or incomplete folder sync.',
      'Proxy, VPN, or IPv6 network path interfering with AutoDiscover or MAPI over HTTP.',
      'Outdated Outlook desktop build or stale Windows/macOS cached credentials.',
      'Corrupted Outlook mail profile.',
    ],
    diagnosticQuestions: [
      'What status appears at the bottom right of the Outlook window?',
      'Does Outlook on the Web (outlook.office.com) show all recent messages up to date?',
      'Does the disconnect occur only when on VPN or a specific Wi-Fi network?',
    ],
    prerequisites: [
      'Supported Microsoft 365 Outlook desktop version.',
      'Active network connectivity to Exchange Online.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Inspect Outlook Connection Status (Windows)',
        osScope: 'Windows (Classic Outlook)',
        instructions: [
          'Hold the Ctrl key and right-click the Outlook icon in the Windows notification area (system tray), then select "Connection Status".',
          'Observe the Status column (Established vs. Disconnected) and Authn column (Bearer/Modern Auth) to document findings for support.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Rebuild Outlook Profile / Resync Cache',
        osScope: 'Windows',
        instructions: [
          'Open Control Panel > Mail (Microsoft Outlook) > Show Profiles > Add to create a clean test profile without deleting the existing profile.',
          'Sign in with your Microsoft 365 email and complete MFA, then check whether folders sync cleanly.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Reset Account Sync in Outlook for Mac',
        osScope: 'macOS',
        instructions: [
          'In Outlook for Mac, open Tools > Accounts (or Settings > Accounts) and check account connection indicator.',
          'Check for pending Office updates via Help > Check for Updates, or remove and re-add the Exchange account in Outlook for Mac.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Use Outlook on the Web as Immediate Continuity',
        osScope: 'Web Browser',
        instructions: [
          'While desktop profile/OST resync completes, use https://outlook.office.com so mail operations remain uninterrupted.',
        ],
      },
    ],
    expectedOutcome:
      'Outlook status bar reports "Connected to: Microsoft Exchange" and Inbox/Sent folders stay synchronized with Outlook on the Web.',
    resolutionVerification:
      'Compare latest timestamped messages in Outlook desktop vs. Outlook on the Web and confirm Connection Status shows Established.',
    escalationConditions: [
      'New Outlook profile fails to connect to Exchange Online or triggers AutoDiscover certificate warnings.',
      'Connection Status shows repeated HTTP/RPC proxy or TLS failures across multiple users.',
    ],
    supportLevel: 'L2',
    requiredPermissions: 'Standard User (new profile test); Administrator (AutoDiscover DNS, proxy, and Exchange policy checks)',
    applicableClients: ['Windows', 'macOS', 'Web Browser'],
    officialReferences: [
      {
        title: 'Outlook displays Disconnected in the status bar',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/outlook/connectivity/outlook-displays-disconnected-in-status',
      },
      {
        title: 'Description of the Connection Status dialog box in Outlook',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/outlook/connectivity/description-of-the-connection-status-dialog-box',
      },
      {
        title: 'Outlook shows Disconnected after enabling modern authentication',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/outlook/authentication/outlook-shows-disconnected-after-enabling-modern-authentication',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Verify AutoDiscover, MAPI over HTTP & Entra Sign-Ins',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'Verify MAPI over HTTP is enabled on the user mailbox in Exchange Online.',
          'Check Microsoft Entra Sign-in logs for Exchange Online authentication errors or Conditional Access blocks.',
          'Verify whether proxy PAC files or split-tunnel VPN routes interfere with *.outlook.office365.com.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 Messaging / Network Engineering with screenshots of the Connection Status dialog and affected network/VPN location.',
    requesterVisible: 1,
  },

  // 10. Microsoft Outlook — Calendar & Shared Mailbox Access
  {
    articleCode: 'KB-M365-010',
    platform: 'Microsoft Outlook',
    title: 'Outlook Calendar Permissions and Shared Mailbox Access Issues',
    problemDescription:
      'Users cannot open a colleague\'s calendar, see Free/Busy errors in Scheduling Assistant, cannot view a shared mailbox, or get permission errors when sending from a shared mailbox.',
    confirmedFacts: [
      'Reading a shared mailbox requires Full Access permission, while sending from it requires separate Send As or Send on Behalf permissions.',
      'Exchange Online permission changes can take 30–60 minutes (and occasionally longer) to propagate to Outlook desktop clients.',
    ],
    symptoms: [
      'Shared mailbox does not appear automatically in Outlook folder pane.',
      'User can read shared mailbox emails, but sending fails with "You do not have the permission to send the message on behalf of the specified user" or "This message could not be sent".',
      'Shared calendar displays "Could not be updated" or Scheduling Assistant shows hashed lines (no Free/Busy data).',
    ],
    possibleCauses: [
      'Missing Full Access, Send As, or Calendar Reviewer/Editor delegation permissions.',
      'Automapping disabled or delayed permission propagation after recent admin assignment.',
      'Cached Exchange Mode shared folder download disabled or OST out of sync.',
      'Attempting to connect a shared mailbox using unsupported POP/IMAP or standalone login.',
    ],
    diagnosticQuestions: [
      'Can you open the shared mailbox or shared calendar in Outlook on the Web (outlook.office.com > profile icon > Open another mailbox)?',
      'When were permissions to the shared mailbox or calendar granted?',
      'Are you unable to read items, unable to send replies, or unable to view Free/Busy availability?',
    ],
    prerequisites: [
      'Confirmed manager/owner approval for shared mailbox or calendar access.',
      'Primary licensed Microsoft 365 user account signed into Outlook.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Verify Permissions in Outlook on the Web',
        osScope: 'Web Browser (All Platforms)',
        instructions: [
          'Sign in to https://outlook.office.com.',
          'Click your profile picture in the top-right > "Open another mailbox", type the shared mailbox email, and test opening it.',
          'For shared calendars, test viewing the colleague\'s calendar in OWA Calendar to distinguish server permissions from desktop cache.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Check Shared Folder Caching & "From" Address (Windows)',
        osScope: 'Windows (Classic Outlook)',
        instructions: [
          'Ensure the From field is visible when composing (Options > From) and select the shared mailbox address.',
          'In File > Account Settings > Account Settings > Change > More Settings > Advanced, verify "Download shared folders" and "Turn on shared calendar improvements" (if supported) are configured consistently.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Open Shared Mailbox / Calendar on macOS',
        osScope: 'macOS (Outlook for Mac)',
        instructions: [
          'In Outlook for Mac, use File > Open > Shared Mailbox (or Tools > Accounts > Delegation and Sharing > Shared With Me) to add the shared mailbox explicitly.',
        ],
      },
    ],
    expectedOutcome:
      'Shared mailbox folders and delegated calendars synchronize properly and authorized users can send replies using the shared address.',
    resolutionVerification:
      'Confirm the shared mailbox displays current Inbox items, shared calendar events update cleanly, and a permitted test send succeeds.',
    escalationConditions: [
      'OWA "Open another mailbox" fails with Access Denied or blank page after 60 minutes of permission assignment.',
      'Send As permission is missing and must be granted by Exchange Admin.',
      'Free/Busy lookup fails across all users or cross-tenant organization relationships.',
    ],
    supportLevel: 'L2',
    requiredPermissions: 'Calendar Owner (calendar sharing); Exchange Administrator (Full Access / Send As delegation)',
    applicableClients: ['Windows', 'macOS', 'Web Browser'],
    officialReferences: [
      {
        title: '"This message could not be sent" error when sending with Send As permission',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/exchange/outlook-issues/this-message-could-not-be-sent-error-when-sending-emails',
      },
      {
        title: 'Can\'t access a shared mailbox using Outlook on the web',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/exchange/user-and-shared-mailboxes/blank-page-access-shared-mailbox',
      },
      {
        title: 'Resolve free/busy errors in Outlook',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/outlook/calendaring/resolve-free-busy-errors',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Verify Mailbox Delegation in Exchange Admin Center',
        requiredRole: 'Administrator',
        instructions: [
          'In Exchange admin center > Recipients > Mailboxes > [Shared Mailbox] > Delegation, verify both "Read and manage (Full Access)" and "Send as" / "Send on behalf" are granted per approved ticket.',
          'Note that permissions granted via mail-enabled security groups do not support Outlook automapping; add explicitly or instruct manual open.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 Exchange Administration if permissions are confirmed in EAC and >2 hours have passed without propagation or if cross-tenant Free/Busy fails.',
    requesterVisible: 1,
  },

  // 11. Microsoft OneDrive — Files Stuck in Synchronization
  {
    articleCode: 'KB-M365-011',
    platform: 'Microsoft OneDrive',
    title: 'OneDrive Files Stuck in Synchronization ("Processing Changes")',
    problemDescription:
      'The OneDrive sync app stays stuck on "Processing changes" or "Looking for changes", shows perpetual blue sync arrows, or fails to upload/download updated files.',
    confirmedFacts: [
      'OneDrive cannot sync files that are actively locked by another process, contain unsupported characters/paths, or exceed sync volume thresholds.',
      'Restarting or unlinking/re-linking the OneDrive sync client refreshes local sync metadata without deleting cloud files.',
    ],
    symptoms: [
      'OneDrive cloud icon displays spinning arrows or "Processing changes" for hours.',
      'Specific files show a red X or pending sync status icon in File Explorer / Finder.',
      'New files saved locally do not appear on OneDrive on the web.',
    ],
    possibleCauses: [
      'File currently open in another application or locked by a crashed Office background process.',
      'Invalid characters, leading/trailing spaces, or path lengths exceeding OS/SharePoint limits.',
      'Very large files or syncing >300,000 items across OneDrive and SharePoint libraries.',
      'Stale OneDrive client cache or paused sync state.',
    ],
    diagnosticQuestions: [
      'Does clicking the OneDrive cloud icon show a specific filename or error message?',
      'Are files visible when you sign in to OneDrive on the web (onedrive.com / office.com)?',
      'Did you recently move or add a large batch of folders or SharePoint library shortcuts?',
    ],
    prerequisites: [
      'Stable internet connection and verified cloud login.',
      'All open Office documents saved and closed before resetting sync.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Inspect OneDrive Activity Center & Pause/Resume Sync',
        osScope: 'Windows & macOS',
        instructions: [
          'Click the OneDrive cloud icon in the Windows taskbar or macOS menu bar to view specific sync warnings or blocked filenames.',
          'Verify sync is not paused; if stuck, choose Settings (gear icon) > Pause syncing > 2 hours, then click Resume syncing.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Fix Problematic Filenames, Paths, and Locked Files',
        osScope: 'Windows & macOS',
        instructions: [
          'Close Word, Excel, PowerPoint, and any apps locking the listed files.',
          'Rename files/folders containing invalid characters (e.g., * : < > ? / \\ |) or shorten deeply nested folder paths.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Restart or Reset OneDrive Sync App',
        osScope: 'Windows',
        instructions: [
          'Close OneDrive (cloud icon > Settings > Pause/Quit OneDrive) and relaunch it from the Start menu.',
          'If still stuck, open OneDrive Settings > Account > Unlink this PC (cloud files remain safe online), then sign back in and point to the existing folder or a clean folder.',
        ],
      },
      {
        stepNumber: 4,
        title: 'Restart or Reset OneDrive on macOS',
        osScope: 'macOS',
        instructions: [
          'Click the OneDrive menu bar icon > Settings > Quit OneDrive, then reopen OneDrive from Applications.',
          'Verify OneDrive has Full Disk Access if prompted by macOS and confirm you are not syncing an excessive number of SharePoint libraries simultaneously.',
        ],
      },
    ],
    expectedOutcome:
      'OneDrive activity center reports "Your files are synced" and newly saved files upload within seconds.',
    resolutionVerification:
      'Create a small test text file in the synced OneDrive folder and confirm it appears on OneDrive on the web with a green checkmark locally.',
    escalationConditions: [
      'Sync error code (e.g., 0x8004de40, 0x80070005, or AADSTS50020) persists after unlinking and re-linking.',
      'User is syncing >300,000 files across SharePoint libraries and requires library cleanup or Add Shortcut guidance.',
    ],
    supportLevel: 'L1',
    requiredPermissions: 'Standard User (pause/resume, rename, unlink/re-link); L1/L2 Support for sync client reset/policy review',
    applicableClients: ['Windows', 'macOS'],
    officialReferences: [
      {
        title: 'Fix OneDrive sync problems',
        url: 'https://support.microsoft.com/en-us/onedrive/fix-onedrive-sync-problems',
      },
      {
        title: 'Troubleshoot OneDrive for Business sync issues',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/sync/troubleshoot-sync-issues',
      },
      {
        title: 'OneDrive folders incorrectly show status as syncing',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/sync/folders-incorrectly-show-status-syncing',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Audit Synced Library Count & SharePoint Health',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'Check how many SharePoint document libraries the user has synced locally and advise removing unused synced libraries ("Stop sync") while keeping "Add shortcut to OneDrive" clean.',
          'Check Microsoft 365 admin center > Health > Service health for SharePoint/OneDrive advisories if multiple users report stuck sync.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 Workplace Technology / SharePoint Admin if repeated unlink/re-link fails or if Intune Known Folder Move (KFM) policy conflicts occur.',
    requesterVisible: 1,
  },

  // 12. Microsoft OneDrive — Insufficient Storage or Sync Errors
  {
    articleCode: 'KB-M365-012',
    platform: 'Microsoft OneDrive',
    title: 'OneDrive Insufficient Storage, Read-Only Site, and Quota Sync Errors',
    problemDescription:
      'Users receive "OneDrive is full", "You don\'t have enough storage space", or "Site is read-only" errors that block uploads, sync, or Outlook attachments.',
    confirmedFacts: [
      'Files inside the OneDrive online Recycle Bin and Preservation Hold Library (when retention policies apply) still count toward site storage quotas.',
      'When OneDrive storage exceeds quota, the site becomes read-only until space is freed or quota is increased.',
    ],
    symptoms: [
      'OneDrive displays "Account frozen" or "You\'re out of storage space" banner.',
      'Files cannot be saved, edited, or uploaded to OneDrive.',
      'Error code 0x8007016a or local disk full message prevents downloading synced files.',
    ],
    possibleCauses: [
      'Cloud OneDrive storage quota exhausted by large media archives, backups, or unemptied Recycle Bin.',
      'Local workstation SSD/disk full while "Always keep on this device" is enabled for large folders.',
      'Personal Microsoft 365 cloud storage shared between OneDrive and Outlook.com attachments exceeded.',
    ],
    diagnosticQuestions: [
      'Is the storage warning referring to your cloud OneDrive quota or your computer\'s local hard drive space?',
      'Have you checked the OneDrive web Recycle Bin for large deleted files still consuming quota?',
      'Are large folders marked "Always keep on this device" consuming local SSD space?',
    ],
    prerequisites: [
      'Access to OneDrive on the web to inspect Manage Storage and Recycle Bin.',
      'Approval from user/manager before permanently deleting obsolete files.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Inspect Cloud Storage Breakdown & Empty Recycle Bin',
        osScope: 'Web Browser (All Platforms)',
        instructions: [
          'Sign in to OneDrive on the web and open Settings (gear icon) > OneDrive settings / Options > Manage storage (or Storage Metrics).',
          'Identify large obsolete files (such as old screen recordings or ISO archives) and delete unneeded items.',
          'Open the OneDrive Recycle bin on the web and permanently delete confirmed obsolete items (note: permanently deleted items cannot be recovered after emptying the second-stage bin).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Reclaim Local Disk Space with Files On-Demand',
        osScope: 'Windows',
        instructions: [
          'In File Explorer, right-click large OneDrive folders you do not need offline and select "Free up space".',
          'Ensure Files On-Demand is enabled in OneDrive Settings > Sync and backup > Advanced settings.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Reclaim Local Disk Space on macOS',
        osScope: 'macOS',
        instructions: [
          'In Finder under the OneDrive location, Control-click large synced folders and select "Free Up Space" so files remain cloud-only until opened.',
          'Check Apple menu > System Settings > General > Storage to verify local Macintosh HD free space.',
        ],
      },
    ],
    expectedOutcome:
      'Storage utilization drops below quota, read-only lock clears, and OneDrive synchronization resumes normally.',
    resolutionVerification:
      'Confirm the storage banner clears on OneDrive web, quota shows available free space, and a test file saves successfully.',
    escalationConditions: [
      'User has emptied Recycle Bin and removed large files, yet OneDrive remains read-only (e.g., Preservation Hold Library consuming quota).',
      'Business requirement justifies a OneDrive storage quota increase by SharePoint Administrator.',
    ],
    supportLevel: 'L1',
    requiredPermissions: 'Standard User (Recycle Bin & Files On-Demand); SharePoint Admin (quota increase / retention review)',
    applicableClients: ['Windows', 'macOS', 'Web Browser'],
    officialReferences: [
      {
        title: 'OneDrive site is read-only after exceeding storage quota',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/sites/site-storage-quota-exceeded',
      },
      {
        title: 'SharePoint Online out of storage space',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/administration/out-of-storage',
      },
      {
        title: 'Fix OneDrive sync problems',
        url: 'https://support.microsoft.com/en-us/onedrive/fix-onedrive-sync-problems',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Check User OneDrive Storage Quota & Preservation Hold',
        requiredRole: 'Administrator',
        instructions: [
          'In Microsoft 365 admin center > Users > Active users > [User] > OneDrive tab, check Storage used vs. Maximum storage.',
          'If Preservation Hold Library is filling the quota due to retention holds, coordinate with Compliance/SharePoint Admin before adjusting user storage limit.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 SharePoint / Compliance Administration if quota is consumed by a Preservation Hold Library or requires tenant storage expansion.',
    requesterVisible: 1,
  },

  // 13. Microsoft OneDrive — File Sharing & Permission Issues
  {
    articleCode: 'KB-M365-013',
    platform: 'Microsoft OneDrive',
    title: 'OneDrive File Sharing Links and Permission Access Errors',
    problemDescription:
      'Recipients cannot open a OneDrive shared link, see "This item might not exist or is no longer available", or cannot edit a file shared with them.',
    confirmedFacts: [
      'OneDrive sharing links support distinct permissions (View vs. Edit) and audiences (Anyone, People in organization, Specific people), and can carry expiration dates.',
      'Moving, renaming, or deleting a file, or revoking a sharing link, invalidates previously distributed links depending on how access was granted.',
    ],
    symptoms: [
      'Recipient clicks a OneDrive link and sees "This item might not exist or is no longer available".',
      'Recipient can view the file in read-only mode but needs Edit access.',
      'Shared folder cannot be added as a shortcut or fails to sync.',
    ],
    possibleCauses: [
      'Sharing link expired, was revoked, or the underlying file was deleted/moved.',
      'Link was created with "Can view" instead of "Can edit", or "People with existing access" when the recipient lacked access.',
      'Recipient signed in with a different account than the one specified in "Specific people".',
      'Organizational OneDrive sharing policies restrict external or anonymous links.',
    ],
    diagnosticQuestions: [
      'Is the recipient an internal colleague or an external user outside the organization?',
      'What exact message does the recipient see when opening the link in an incognito browser?',
      'Does the recipient need View-only access or Edit access?',
    ],
    prerequisites: [
      'File exists in the owner\'s OneDrive and owner has sharing enabled.',
      'Confirmed recipient email address.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Inspect and Re-issue Permissions via Manage Access',
        osScope: 'Web Browser (OneDrive Web)',
        instructions: [
          'Sign in to OneDrive on the web, select the file or folder, click the three dots (...) > Manage access.',
          'Verify whether the recipient\'s name or an active sharing link is listed with the correct "Can view" or "Can edit" level.',
          'If missing or expired, remove stale links and generate a fresh Share link specifying "Specific people" (or organization-permitted scope) with the required Edit/View permission.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Share Directly from Desktop Explorer / Finder',
        osScope: 'Windows & macOS',
        instructions: [
          'Right-click (Windows) or Control-click (macOS) the synced OneDrive file and choose Share.',
          'Click the pencil/permission icon next to the recipient field to toggle "Can edit" vs. "Can view" before sending.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Verify Recipient Sign-In Account',
        osScope: 'Web Browser & Mobile',
        instructions: [
          'Ask the recipient to open the link in a private/incognito browser window and confirm they sign in with the exact email address entered in the Share dialog.',
        ],
      },
    ],
    expectedOutcome:
      'Recipient opens the OneDrive file with the intended View or Edit permissions without broken-link or permission errors.',
    resolutionVerification:
      'Confirm the recipient appears under Manage Access and successfully opens (or edits) the shared file.',
    escalationConditions: [
      'Sharing options are completely blocked across OneDrive for Business.',
      'File appears intact for owner, yet all recipients receive "This item might not exist" even with fresh links.',
    ],
    supportLevel: 'L1',
    requiredPermissions: 'File Owner (Manage Access); SharePoint/OneDrive Admin (tenant sharing defaults)',
    applicableClients: ['Windows', 'macOS', 'Web Browser', 'Mobile (iOS / Android)'],
    officialReferences: [
      {
        title: '"This item might not exist" error in SharePoint or OneDrive',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/sharing-and-permissions/this-item-might-not-exist-error',
      },
      {
        title: 'Overview of external sharing in SharePoint and OneDrive in Microsoft 365',
        url: 'https://learn.microsoft.com/en-us/sharepoint/external-sharing-overview',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Check OneDrive Sharing Policy & Link Expiration',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'In SharePoint admin center > Policies > Sharing, verify organization-wide OneDrive external sharing level and default link expiration policies.',
          'Verify the affected user\'s OneDrive sharing setting in Microsoft 365 admin center has not been restricted.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate to L2 SharePoint/OneDrive Administration if Manage Access fails to persist or site-level sharing settings were altered unexpectedly.',
    requesterVisible: 1,
  },

  // 14. Microsoft OneDrive — Deleted File Recovery & Version History
  {
    articleCode: 'KB-M365-014',
    platform: 'Microsoft OneDrive',
    title: 'OneDrive Deleted File Recovery and File Version History Restoration',
    problemDescription:
      'Users accidentally deleted files/folders from OneDrive or overwrote important document changes and need to restore prior versions or recover items from the Recycle Bin.',
    confirmedFacts: [
      'Deleting a synced OneDrive file locally moves it to both the OS Trash/Recycle Bin and the OneDrive web Recycle Bin.',
      'OneDrive retains previous file versions and supports restoring individual versions or rolling back OneDrive (within retention limits).',
    ],
    symptoms: [
      'Files or folders are missing from local OneDrive folder after accidental deletion.',
      'A document was accidentally overwritten, corrupted, or saved over by a collaborator.',
      'Right-click "Version history" is unavailable locally or fails to load.',
    ],
    possibleCauses: [
      'Accidental user deletion locally or on another synced device.',
      'Unintended edits or AutoSave overwriting earlier document content.',
      'Deletion occurred recently enough to still reside in First-Stage or Second-Stage Recycle Bin.',
    ],
    diagnosticQuestions: [
      'Approximately when was the file deleted or overwritten?',
      'Was the file stored in your personal/work OneDrive or inside a shared Microsoft Teams / SharePoint library?',
      'Have you checked the OneDrive web Recycle Bin yet?',
    ],
    prerequisites: [
      'Sign-in access to OneDrive on the web.',
      'Deletion or modification occurred within the tenant/account retention window.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Restore Deleted Files from OneDrive Web Recycle Bin',
        osScope: 'Web Browser (All Platforms)',
        instructions: [
          'Sign in to OneDrive on the web (onedrive.com for personal, or via office.com > OneDrive for work/school).',
          'Select "Recycle bin" in the left navigation pane.',
          'Select the missing files or folders and click "Restore" at the top. For work/school accounts, if not found there, scroll to the bottom and check "Second-stage recycle bin".',
        ],
      },
      {
        stepNumber: 2,
        title: 'Check Local OS Recycle Bin / Trash',
        osScope: 'Windows & macOS',
        instructions: [
          'If the file was deleted locally before syncing, check Windows Recycle Bin or macOS Trash and restore the file.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Restore a Previous Version via Version History',
        osScope: 'Web Browser (Recommended) & Windows/macOS',
        instructions: [
          'On OneDrive web, right-click (or select the three dots next to) the overwritten file and select "Version history".',
          'Review timestamps and file sizes, click the three dots (...) beside the desired earlier version, and select "Restore" (or "Download" to compare safely first).',
        ],
      },
      {
        stepNumber: 4,
        title: 'Use "Restore your OneDrive" for Mass Recovery',
        osScope: 'Web Browser',
        instructions: [
          'If many files were deleted or affected at once, go to OneDrive Settings (gear icon) > Restore your OneDrive (or Options > Restore your OneDrive) and follow the guided timeline to roll back to before the incident.',
        ],
      },
    ],
    expectedOutcome:
      'Deleted items return to their original OneDrive folder path or the selected earlier file version becomes the active version.',
    resolutionVerification:
      'Open the restored file in OneDrive web and locally to confirm intact content and version timestamp.',
    escalationConditions: [
      'File is absent from both First-Stage and Second-Stage Recycle Bins (past retention window).',
      'Suspected ransomware or bulk unauthorized file encryption/deletion requiring Security Operations review.',
    ],
    supportLevel: 'Self-Service',
    requiredPermissions: 'Standard User / File Owner; SharePoint Admin for site collection second-stage recovery',
    applicableClients: ['Windows', 'macOS', 'Web Browser'],
    officialReferences: [
      {
        title: 'Restore files deleted from your OneDrive',
        url: 'https://support.microsoft.com/en-us/onedrive/restore-your-onedrive-files',
      },
      {
        title: 'Changes to default versioning setting for document libraries',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/sharepoint/lists-and-libraries/library-versioning-setting-changes',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Check Second-Stage Recycle Bin & Retention Holds',
        requiredRole: 'Administrator',
        instructions: [
          'If a user cannot locate deleted files in their Recycle bin, verify SharePoint/OneDrive Second-stage recycle bin and check whether Microsoft Purview retention policies or backup snapshots hold a copy.',
          'If mass unexpected deletion occurred, inspect Microsoft 365 unified audit logs and Entra Sign-in logs before running Restore OneDrive.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate immediately to Security Operations if bulk deletions/renames suggest account compromise or ransomware activity.',
    requesterVisible: 1,
  },

  // 15. Microsoft 365 & Entra ID — MFA, Account Access & Authentication
  {
    articleCode: 'KB-M365-015',
    platform: 'Microsoft 365 & Entra ID',
    title: 'Microsoft Entra ID MFA, Account Lockout, and Authentication Problems',
    problemDescription:
      'Users cannot complete Multi-Factor Authentication (MFA), do not receive Microsoft Authenticator push prompts or SMS/voice codes, or are locked out after changing phones or repeated failed logins.',
    confirmedFacts: [
      'Microsoft Entra ID validates identity and enforces MFA/Conditional Access policies before issuing access tokens to Teams, Outlook, SharePoint, and OneDrive.',
      'Support engineers must NEVER request a user\'s password, MFA verification codes, or recovery codes, and must NEVER recommend disabling MFA globally as a troubleshooting shortcut.',
    ],
    symptoms: [
      'Microsoft Authenticator push notification never arrives on the user\'s phone.',
      'User replaced or lost their mobile phone and can no longer approve sign-in requests.',
      'Sign-in fails with "Your account is temporarily locked" or "We didn\'t receive the expected response".',
      'Error AADSTS50020 or MFA timeout error appears in the browser or desktop app.',
    ],
    possibleCauses: [
      'Mobile device lacks active internet/notifications, or Do Not Disturb / battery optimization suppresses Authenticator prompts.',
      'Device time drift out of sync with network time causing TOTP 6-digit codes to fail.',
      'User replaced phone without migrating or re-registering MFA methods.',
      'Account temporarily locked by Entra Smart Lockout due to repeated failed sign-in attempts.',
    ],
    diagnosticQuestions: [
      'Which MFA method are you using (Microsoft Authenticator push, 6-digit TOTP code, SMS, or hardware key)?',
      'Did you recently replace your phone, change your phone number, or reinstall Microsoft Authenticator?',
      'Do you have a secondary verification method configured (such as an alternate method on the sign-in prompt)?',
    ],
    prerequisites: [
      'Verify user identity using approved Help Desk verification procedures before requesting or performing any MFA reset.',
      'NEVER ask the user for their password, MFA one-time codes, or recovery keys.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Verify Mobile Connectivity & Open Authenticator Manually',
        osScope: 'Mobile (iOS / Android)',
        instructions: [
          'Confirm the phone has active Wi-Fi or cellular data and Do Not Disturb is not silencing notifications.',
          'Open the Microsoft Authenticator app directly; pending sign-in approval prompts often appear inside the app even if the lock-screen notification banner did not display.',
          'Verify automatic date & time is enabled in iOS/Android settings if using 6-digit verification codes.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Try an Alternative Registered Sign-In Method',
        osScope: 'Web Browser (Windows & macOS)',
        instructions: [
          'On the Microsoft sign-in prompt, click "I can\'t use my Microsoft Authenticator app right now" or "Sign in another way" to use a registered backup method.',
          'If you still have access to one signed-in session, visit https://mysignins.microsoft.com/security-info to add or update your verification methods.',
        ],
      },
      {
        stepNumber: 3,
        title: 'Request Identity-Verified MFA Re-registration (Lost/New Phone)',
        osScope: 'All Platforms',
        instructions: [
          'If you lost your device or changed phones and have no backup MFA method, contact the IT Service Desk and complete identity verification so an authorized administrator can trigger "Require re-register multifactor authentication".',
        ],
      },
    ],
    expectedOutcome:
      'User completes MFA verification cleanly (or re-registers Authenticator on a new phone) and obtains valid Microsoft 365 access.',
    resolutionVerification:
      'Confirm user signs in to https://www.office.com in a clean browser session and completes an MFA challenge without loop or timeout.',
    escalationConditions: [
      'User has lost all MFA devices and requires administrator-triggered MFA re-registration or Temporary Access Pass.',
      'Entra Sign-in Logs show repeated unexpected sign-in attempts or suspicious impossible-travel alerts.',
      'Only Global Administrator is locked out of the tenant (requires Microsoft Data Protection escalation).',
    ],
    supportLevel: 'L2',
    requiredPermissions: 'Standard User (backup method / My Sign-Ins); Authentication Administrator / Entra Admin (MFA reset & Sign-in logs)',
    applicableClients: ['Windows', 'macOS', 'Web Browser', 'Mobile (iOS / Android)'],
    officialReferences: [
      {
        title: 'Troubleshoot Azure Multi-Factor Authentication issues',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/entra/entra-id/mfa/troubleshoot-azure-mfa-issue',
      },
      {
        title: 'Reset MFA setting after phone number changes / lost phone',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/entra/entra-id/mfa/cannot-use-mfa-signin-lose-phone',
      },
      {
        title: 'Error AADSTS50020 - user account from identity provider does not exist in tenant',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/entra/entra-id/app-integration/error-code-aadsts50020-user-account-identity-provider-does-not-exist',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Inspect Entra ID Sign-In Logs & Authentication Details',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'In Microsoft Entra admin center > Monitoring & health > Sign-in logs, filter by the affected user and review the "Authentication Details" and "Conditional Access" tabs.',
          'Check for error codes (e.g., AADSTS500121 authentication failed during MFA, or Smart Lockout triggers).',
        ],
      },
      {
        stepNumber: 2,
        title: 'Trigger MFA Re-Registration After Identity Verification',
        requiredRole: 'Administrator (Authentication Admin / User Admin)',
        instructions: [
          'After completing strict out-of-band identity verification per company policy, open Entra admin center > Users > [User] > Authentication methods.',
          'Select "Require re-register multifactor authentication" (or issue a time-limited Temporary Access Pass if policy permits) rather than disabling MFA.',
        ],
      },
    ],
    internalEscalationNote:
      'Never disable MFA or Conditional Access policies to bypass an auth issue. Escalate suspicious lockouts or Global Admin lockouts immediately to L2 Identity / Security Operations.',
    requesterVisible: 1,
  },

  // 16. Microsoft 365 — Service Interruption & Incident Escalation
  {
    articleCode: 'KB-M365-016',
    platform: 'Microsoft 365 & Entra ID',
    title: 'Microsoft 365 Service Interruption Triage and Incident Escalation',
    problemDescription:
      'Multiple users simultaneously experience outages or degraded performance across Microsoft Teams, Exchange Online, SharePoint, or OneDrive, requiring service health verification and coordinated escalation.',
    confirmedFacts: [
      'A single-user issue usually points to local device/account state, whereas simultaneous failures across multiple users, locations, and clients indicate a potential network, identity, or Microsoft 365 cloud service incident.',
      'Administrators verify active cloud disruptions via Microsoft 365 admin center > Health > Service health.',
    ],
    symptoms: [
      'Multiple colleagues report identical failures (e.g., Teams messages failing, Exchange delays, SharePoint 503 errors) at the same time.',
      'Issues persist across desktop, web, and mobile clients on different networks.',
      'Microsoft 365 apps load slowly or show temporary service unavailable banners.',
    ],
    possibleCauses: [
      'Active Microsoft 365 cloud service incident or advisory in the tenant\'s region.',
      'Corporate ISP, DNS, firewall, or identity provider (SSO/AD FS) disruption affecting all users.',
      'Recent tenant-wide configuration or Conditional Access policy change.',
    ],
    diagnosticQuestions: [
      'How many users or departments are impacted, and are they in one office or across multiple locations?',
      'Which specific Microsoft 365 workloads are failing (Teams, Outlook, SharePoint, OneDrive, or sign-in)?',
      'What exact timestamp did the disruption start, and does it fail on both corporate Wi-Fi and mobile cellular data?',
    ],
    prerequisites: [
      'Clear record of start timestamp, affected applications, and sample error messages.',
      'Avoid repeatedly resetting passwords or clearing caches across all users during a confirmed service outage.',
    ],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Determine Scope (Single User vs. Broad Impact)',
        osScope: 'All Platforms',
        instructions: [
          'Check whether colleagues in the same office or working remotely are experiencing the exact same issue.',
          'If available, test accessing https://www.office.com on a separate network (such as cellular hotspot) to distinguish local ISP/office outage from cloud disruption.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Preserve Work and Report Consolidated Evidence',
        osScope: 'Windows, macOS, Web Browser & Mobile',
        instructions: [
          'Save unsynced local work to a safe local folder temporarily rather than repeatedly forcing sign-outs or profile rebuilds.',
          'Submit or update a ResolveHub incident including the exact start time, affected workload, and screenshot/error text.',
        ],
      },
    ],
    expectedOutcome:
      'Support team distinguishes local outages from Microsoft 365 service incidents quickly, avoids unnecessary client resets, and provides accurate status updates until service restoration.',
    resolutionVerification:
      'Confirm Microsoft 365 Service Health status transitions to "Service restored" (or local network issue is resolved) and test Teams/Outlook/SharePoint functionality across sample users.',
    escalationConditions: [
      'Two or more users confirm identical cloud workload failures simultaneously.',
      'Microsoft 365 Service Health shows an active Incident or Advisory impacting the tenant.',
      'Admin center is unreachable or widespread sign-in failure affects the organization.',
    ],
    supportLevel: 'L2',
    requiredPermissions: 'Standard User (scope reporting); Service Support Admin / Global Reader (Service Health); Admin (Microsoft Support ticket)',
    applicableClients: ['Windows', 'macOS', 'Web Browser', 'Mobile (iOS / Android)'],
    officialReferences: [
      {
        title: 'How to check Microsoft 365 service health',
        url: 'https://learn.microsoft.com/en-us/microsoft-365/enterprise/view-service-health?view=o365-worldwide',
      },
      {
        title: 'Get support in Microsoft 365 admin center',
        url: 'https://learn.microsoft.com/en-us/microsoft-365/admin/get-help-support?view=o365-worldwide',
      },
      {
        title: 'Microsoft 365 troubleshooting for admins and IT professionals',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoft-365/',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Verify Microsoft 365 Service Health Dashboard & Incident IDs',
        requiredRole: 'Support Agent / Administrator',
        instructions: [
          'Sign in to https://admin.microsoft.com and navigate to Health > Service health.',
          'Check for active Advisories or Incidents (e.g., EX/TM/SP/OD incident IDs), review "User impact" and "Next update", and link the ResolveHub parent incident.',
          'If admin.microsoft.com is unreachable, check official public status feeds (such as @MSFT365status) and test from an external network to rule out corporate ISP/DNS failure.',
        ],
      },
      {
        stepNumber: 2,
        title: 'Open Microsoft Support Request & Coordinate Major Incident',
        requiredRole: 'Administrator',
        instructions: [
          'If no active Microsoft Service Health incident matches a verified tenant-wide disruption, use Microsoft 365 admin center > Support > Help & support to open an official Microsoft support case.',
          'Link duplicate user tickets in ResolveHub to a single Major Incident and publish regular stakeholder communications.',
        ],
      },
    ],
    internalEscalationNote:
      'Escalate immediately to IT Service Desk Lead / L2 Cloud Operations as a High/Critical Major Incident when multiple users or departments lose core M365 productivity.',
    requesterVisible: 1,
  },
];
