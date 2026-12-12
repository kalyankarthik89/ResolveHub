import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { SLA_HOURS_BY_PRIORITY } from '../constants/incident.constants.js';
import { hashPassword } from '../security/crypto.js';
import { closeDb, initDatabase } from './index.js';
import { KB_ARTICLES } from './kbSeedData.js';
import { M365_SIMULATED_SCENARIOS } from './m365ScenarioSeedData.js';

const LEGACY_PASSWORD_PLACEHOLDER = 'PHASE3_AUTH_NOT_CONFIGURED';

export const DEMO_USERS = [
  {
    fullName: 'Priya Nair',
    email: 'priya.nair@resolvehub.demo',
    role: 'admin',
    department: 'Infrastructure & Operations',
    jobTitle: 'IT Service Desk Lead',
  },
  {
    fullName: 'Marcus Vance',
    email: 'marcus.vance@resolvehub.demo',
    role: 'agent',
    department: 'Network Engineering',
    jobTitle: 'Senior Network Support Engineer',
  },
  {
    fullName: 'Elena Rostova',
    email: 'elena.rostova@resolvehub.demo',
    role: 'agent',
    department: 'Security Operations',
    jobTitle: 'IAM & Security Analyst',
  },
  {
    fullName: 'Devon Brooks',
    email: 'devon.brooks@resolvehub.demo',
    role: 'agent',
    department: 'Workplace Technology',
    jobTitle: 'Systems Support Specialist',
  },
  {
    fullName: 'Kenji Takahashi',
    email: 'kenji.takahashi@resolvehub.demo',
    role: 'agent',
    department: 'Cloud & Platform',
    jobTitle: 'Cloud Support Engineer',
  },
  {
    fullName: 'Hannah Abbott',
    email: 'hannah.abbott@resolvehub.demo',
    role: 'requester',
    department: 'Finance',
    jobTitle: 'Financial Controller',
  },
  {
    fullName: 'Carlos Mendez',
    email: 'carlos.mendez@resolvehub.demo',
    role: 'requester',
    department: 'Sales Operations',
    jobTitle: 'Regional Account Director',
  },
  {
    fullName: 'Sophia Patel',
    email: 'sophia.patel@resolvehub.demo',
    role: 'requester',
    department: 'Product Engineering',
    jobTitle: 'Staff Software Engineer',
  },
];

function hoursOffsetIso(baseDate, deltaHours) {
  const dt = new Date(baseDate.getTime() + deltaHours * 3600 * 1000);
  return dt.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

const BASE_SEED_DATE = new Date('2026-12-01T08:00:00Z');

export const DEMO_INCIDENTS = [
  // Network (5)
  {
    ticketNumber: 'INC-1001',
    title: 'Core switch Gi1/0/24 port flapping in Building A',
    description:
      'Distribution switch in Building A IDF-3 is logging repeated link-down/link-up transitions affecting 40 wired workstations.',
    category: 'network',
    priority: 'critical',
    impact: 'enterprise',
    urgency: 'high',
    status: 'in_progress',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'marcus.vance@resolvehub.demo',
    createdOffsetHours: 0,
    initialComment: 'Replaced SFP transceiver on port Gi1/0/24; monitoring CRC error counters for 2 hours.',
  },
  {
    ticketNumber: 'INC-1002',
    title: 'Intermittent internal DNS resolution timeouts for corp.internal',
    description:
      'Engineering hosts on VLAN 120 experience 4-second DNS lookup stalls when querying secondary resolver 10.20.4.12.',
    category: 'network',
    priority: 'high',
    impact: 'department',
    urgency: 'high',
    status: 'open',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'marcus.vance@resolvehub.demo',
    createdOffsetHours: 6,
  },
  {
    ticketNumber: 'INC-1003',
    title: 'Wi-Fi 6E packet loss on Floor 4 East Wing',
    description:
      'Multiple users report Teams audio dropouts and roaming disconnects near conference rooms 4E-1 through 4E-4.',
    category: 'network',
    priority: 'medium',
    impact: 'department',
    urgency: 'medium',
    status: 'open',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: null,
    createdOffsetHours: 14,
  },
  {
    ticketNumber: 'INC-1004',
    title: 'BGP peering flap on Austin branch edge router',
    description:
      'Secondary ISP tunnel dropped twice overnight causing brief failover to LTE backup link.',
    category: 'network',
    priority: 'high',
    impact: 'department',
    urgency: 'high',
    status: 'resolved',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: 'marcus.vance@resolvehub.demo',
    createdOffsetHours: 20,
    resolvedOffsetHours: 26,
    initialComment: 'ISP confirmed fiber splice maintenance completed; BGP session stable for 24h.',
  },
  {
    ticketNumber: 'INC-1005',
    title: 'DHCP lease pool 92% utilized on guest wireless VLAN',
    description:
      'Visitor onboarding devices intermittently fail to obtain IP addresses during quarterly sales kickoff.',
    category: 'network',
    priority: 'medium',
    impact: 'department',
    urgency: 'medium',
    status: 'closed',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: 'marcus.vance@resolvehub.demo',
    createdOffsetHours: 28,
    resolvedOffsetHours: 32,
    closedOffsetHours: 36,
  },

  // VPN (5)
  {
    ticketNumber: 'INC-1006',
    title: 'AnyConnect VPN split-tunnel routing drops internal Git traffic',
    description:
      'Remote engineers connected to US-West VPN gateway cannot reach internal Git mirror while public internet traffic succeeds.',
    category: 'vpn',
    priority: 'critical',
    impact: 'enterprise',
    urgency: 'high',
    status: 'open',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'marcus.vance@resolvehub.demo',
    createdOffsetHours: 34,
  },
  {
    ticketNumber: 'INC-1007',
    title: 'MFA push prompt timing out during VPN authentication',
    description:
      'Users authenticating via corporate VPN client receive push notification 45 seconds late, causing session timeout.',
    category: 'vpn',
    priority: 'high',
    impact: 'enterprise',
    urgency: 'medium',
    status: 'in_progress',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'elena.rostova@resolvehub.demo',
    createdOffsetHours: 40,
    initialComment: 'Tracing RADIUS proxy latency between VPN concentrator and MFA tenant.',
  },
  {
    ticketNumber: 'INC-1008',
    title: 'macOS Sequoia MTU fragmentation on remote VPN tunnel',
    description:
      'Large HTTPS payloads stall over VPN for MacBook M3 users until MTU is lowered from 1400 to 1280.',
    category: 'vpn',
    priority: 'medium',
    impact: 'department',
    urgency: 'medium',
    status: 'resolved',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'marcus.vance@resolvehub.demo',
    createdOffsetHours: 46,
    resolvedOffsetHours: 53,
  },
  {
    ticketNumber: 'INC-1009',
    title: 'Contractor VPN group profile expired prematurely',
    description:
      'External audit partner lost VPN gateway access 10 days before contract end date.',
    category: 'vpn',
    priority: 'medium',
    impact: 'individual',
    urgency: 'high',
    status: 'closed',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'elena.rostova@resolvehub.demo',
    createdOffsetHours: 52,
    resolvedOffsetHours: 55,
    closedOffsetHours: 58,
  },
  {
    ticketNumber: 'INC-1010',
    title: 'High RTT latency on EMEA Frankfurt VPN concentrator',
    description:
      'London and Dublin employees routed to Frankfurt gateway report 210ms latency during morning hours.',
    category: 'vpn',
    priority: 'low',
    impact: 'department',
    urgency: 'low',
    status: 'open',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: null,
    createdOffsetHours: 60,
  },

  // Hardware (5)
  {
    ticketNumber: 'INC-1011',
    title: 'NVMe SMART wear-level warning on Finance controller laptop',
    description:
      'Endpoint telemetry flagged pre-failure disk health warning on MacBook Pro asset #RH-4419.',
    category: 'hardware',
    priority: 'high',
    impact: 'individual',
    urgency: 'high',
    status: 'in_progress',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'devon.brooks@resolvehub.demo',
    createdOffsetHours: 66,
    initialComment: 'Prepared replacement loaner workstation and initiated Time Machine/MDM migration.',
  },
  {
    ticketNumber: 'INC-1012',
    title: 'Thunderbolt dock dropping dual 4K monitors after sleep',
    description:
      'Workstation requires full USB-C power cycle after waking from overnight sleep on desk 3B-14.',
    category: 'hardware',
    priority: 'low',
    impact: 'individual',
    urgency: 'low',
    status: 'open',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'devon.brooks@resolvehub.demo',
    createdOffsetHours: 72,
  },
  {
    ticketNumber: 'INC-1013',
    title: 'Boardroom AV ceiling microphone producing severe echo',
    description:
      'DSP echo cancellation fails during hybrid Zoom/Webex calls in Executive Boardroom 5A.',
    category: 'hardware',
    priority: 'medium',
    impact: 'department',
    urgency: 'medium',
    status: 'resolved',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: 'devon.brooks@resolvehub.demo',
    createdOffsetHours: 78,
    resolvedOffsetHours: 82,
  },
  {
    ticketNumber: 'INC-1014',
    title: 'Thermal throttling on engineering build workstation',
    description:
      'CPU package hits 99C during local container builds; fan acoustics indicate dust blockage or bearing fault.',
    category: 'hardware',
    priority: 'low',
    impact: 'individual',
    urgency: 'medium',
    status: 'closed',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'devon.brooks@resolvehub.demo',
    createdOffsetHours: 84,
    resolvedOffsetHours: 90,
    closedOffsetHours: 94,
  },
  {
    ticketNumber: 'INC-1015',
    title: 'Lobby visitor badge thermal printer offline',
    description:
      'Reception Zebra badge printer displays NIC link fault and is unreachable on print server.',
    category: 'hardware',
    priority: 'medium',
    impact: 'department',
    urgency: 'medium',
    status: 'open',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: null,
    createdOffsetHours: 92,
  },

  // Software (5)
  {
    ticketNumber: 'INC-1016',
    title: 'ERP quarterly close CSV export crashing with 504 timeout',
    description:
      'Month-end ledger export for >15,000 line items times out behind internal reverse proxy.',
    category: 'software',
    priority: 'critical',
    impact: 'department',
    urgency: 'high',
    status: 'in_progress',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'kenji.takahashi@resolvehub.demo',
    createdOffsetHours: 98,
    initialComment: 'Increased upstream proxy read timeout in staging and profiling slow SQL join.',
  },
  {
    ticketNumber: 'INC-1017',
    title: 'JetBrains floating license server unreachable from subnet 10.42.0.0/16',
    description:
      'Developers in new lab VLAN receive connection refused on port 8080 when checking out IDE seats.',
    category: 'software',
    priority: 'high',
    impact: 'department',
    urgency: 'high',
    status: 'resolved',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'kenji.takahashi@resolvehub.demo',
    createdOffsetHours: 104,
    resolvedOffsetHours: 107,
  },
  {
    ticketNumber: 'INC-1018',
    title: 'Outlook macOS desktop client failing to sync shared mailbox',
    description:
      'ar-invoices@ shared mailbox stopped updating new messages since yesterday afternoon.',
    category: 'software',
    priority: 'medium',
    impact: 'individual',
    urgency: 'medium',
    status: 'open',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'devon.brooks@resolvehub.demo',
    createdOffsetHours: 112,
  },
  {
    ticketNumber: 'INC-1019',
    title: 'Endpoint EDR sensor consuming 85% CPU during npm builds',
    description:
      'Real-time file scan hook spikes CPU when node_modules extraction runs on developer laptops.',
    category: 'software',
    priority: 'medium',
    impact: 'department',
    urgency: 'medium',
    status: 'in_progress',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'elena.rostova@resolvehub.demo',
    createdOffsetHours: 118,
  },
  {
    ticketNumber: 'INC-1020',
    title: 'Self-hosted CI runner Docker overlay2 storage exhausted',
    description:
      'Linux build agents 04 and 05 fail jobs with "no space left on device" during image pull.',
    category: 'software',
    priority: 'high',
    impact: 'department',
    urgency: 'high',
    status: 'closed',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'kenji.takahashi@resolvehub.demo',
    createdOffsetHours: 124,
    resolvedOffsetHours: 126,
    closedOffsetHours: 129,
  },

  // Access Management (5)
  {
    ticketNumber: 'INC-1021',
    title: 'Okta SSO SCIM provisioning stalled for new Sales hires',
    description:
      'Five new account executives onboarded Monday still lack CRM and Slack workspace access.',
    category: 'access',
    priority: 'high',
    impact: 'department',
    urgency: 'high',
    status: 'in_progress',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: 'elena.rostova@resolvehub.demo',
    createdOffsetHours: 132,
  },
  {
    ticketNumber: 'INC-1022',
    title: 'SharePoint Q4 Audit library returning 403 Forbidden',
    description:
      'Finance controller cannot open restricted audit folder despite membership in Finance-Leads AD group.',
    category: 'access',
    priority: 'medium',
    impact: 'individual',
    urgency: 'high',
    status: 'open',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'elena.rostova@resolvehub.demo',
    createdOffsetHours: 138,
  },
  {
    ticketNumber: 'INC-1023',
    title: 'GitHub Enterprise SAML group mapping out of sync',
    description:
      'Platform engineers added to core-infra Okta group are not automatically granted repo write permissions.',
    category: 'access',
    priority: 'medium',
    impact: 'department',
    urgency: 'medium',
    status: 'resolved',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'kenji.takahashi@resolvehub.demo',
    createdOffsetHours: 144,
    resolvedOffsetHours: 149,
  },
  {
    ticketNumber: 'INC-1024',
    title: 'Legacy billing service account locked after key rotation',
    description:
      'Automated nightly invoice batch job failed authentication following scheduled secret rotation.',
    category: 'access',
    priority: 'high',
    impact: 'department',
    urgency: 'high',
    status: 'closed',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'priya.nair@resolvehub.demo',
    createdOffsetHours: 150,
    resolvedOffsetHours: 152,
    closedOffsetHours: 156,
  },
  {
    ticketNumber: 'INC-1025',
    title: 'New hire MacBook failed automated MDM Jamf enrollment',
    description:
      'Device booted into local setup assistant without pulling corporate Wi-Fi profile and FileVault policy.',
    category: 'access',
    priority: 'low',
    impact: 'individual',
    urgency: 'medium',
    status: 'open',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: 'devon.brooks@resolvehub.demo',
    createdOffsetHours: 158,
  },

  // Security (5)
  {
    ticketNumber: 'INC-1026',
    title: 'Impossible-travel sign-in alert on corporate SSO account',
    description:
      'SIEM flagged login attempts from two continents within 12 minutes; session tokens preemptively revoked.',
    category: 'security',
    priority: 'critical',
    impact: 'enterprise',
    urgency: 'high',
    status: 'in_progress',
    requesterEmail: 'carlos.mendez@resolvehub.demo',
    assigneeEmail: 'elena.rostova@resolvehub.demo',
    createdOffsetHours: 164,
    initialComment: 'Confirmed user was traveling; verifying VPN exit node IP vs anomalous ASN.',
  },
  {
    ticketNumber: 'INC-1027',
    title: 'Internal HR portal TLS certificate expiring in 48 hours',
    description:
      'Automated certificate monitor alerted that *.corp.resolvehub.local cert expires on Dec 11.',
    category: 'security',
    priority: 'high',
    impact: 'enterprise',
    urgency: 'high',
    status: 'open',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'kenji.takahashi@resolvehub.demo',
    createdOffsetHours: 170,
  },
  {
    ticketNumber: 'INC-1028',
    title: 'Targeted phishing email spoofing CFO invoice approval',
    description:
      'Three finance team members reported lookalike domain email; mail gateway quarantine rule requested.',
    category: 'security',
    priority: 'critical',
    impact: 'enterprise',
    urgency: 'high',
    status: 'resolved',
    requesterEmail: 'hannah.abbott@resolvehub.demo',
    assigneeEmail: 'elena.rostova@resolvehub.demo',
    createdOffsetHours: 176,
    resolvedOffsetHours: 178,
    initialComment: 'Purged 14 delivered copies from Exchange and blocked sender domain at SEG.',
  },
  {
    ticketNumber: 'INC-1029',
    title: 'Unapproved USB mass storage device blocked on lab host',
    description:
      'DLP policy blocked removable flash drive on QA test bench; requesting security exception review.',
    category: 'security',
    priority: 'low',
    impact: 'individual',
    urgency: 'low',
    status: 'closed',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: 'elena.rostova@resolvehub.demo',
    createdOffsetHours: 182,
    resolvedOffsetHours: 188,
    closedOffsetHours: 192,
  },
  {
    ticketNumber: 'INC-1030',
    title: 'Port scan anomaly detected on DMZ staging subnet',
    description:
      'IDS logged sequential TCP SYN probes targeting staging API hosts from internal QA scanner IP.',
    category: 'security',
    priority: 'medium',
    impact: 'department',
    urgency: 'medium',
    status: 'open',
    requesterEmail: 'sophia.patel@resolvehub.demo',
    assigneeEmail: null,
    createdOffsetHours: 188,
  },
];

/**
 * Deterministically and idempotently seeds demonstration users and 30 demo incidents.
 * - Refuses privileged demo account seeding in production environments.
 * - Hashes all demo passwords with scrypt.
 * - Never overwrites existing hashed passwords or user-created records on restart/reseed.
 */
export async function seedDemoData(
  db,
  { demoPassword = env.demoSeedPassword, includePrivileged = !env.isProduction } = {}
) {
  if (env.isProduction) {
    return {
      skipped: true,
      reason: 'Demonstration account seeding is disabled in production environments.',
      seededUsers: 0,
      insertedIncidents: 0,
      totalDemoIncidents: DEMO_INCIDENTS.length,
    };
  }

  if (!demoPassword || typeof demoPassword !== 'string') {
    throw new Error(
      'DEMO_SEED_PASSWORD is required to seed local development demo accounts (set it in backend/.env).'
    );
  }

  const usersToSeed = includePrivileged
    ? DEMO_USERS
    : DEMO_USERS.filter((user) => user.role === 'requester');

  const existingUsersByEmail = new Map(
    db
      .prepare('SELECT id, email, password_hash AS passwordHash FROM users')
      .all()
      .map((row) => [row.email.toLowerCase(), row])
  );

  // Pre-hash asynchronously before entering the synchronous SQLite transaction.
  const preparedUsers = [];
  for (const user of usersToSeed) {
    const existing = existingUsersByEmail.get(user.email.toLowerCase());
    if (!existing) {
      preparedUsers.push({
        action: 'insert',
        user,
        passwordHash: await hashPassword(demoPassword),
      });
    } else if (existing.passwordHash === LEGACY_PASSWORD_PLACEHOLDER) {
      preparedUsers.push({
        action: 'upgrade_hash',
        id: existing.id,
        passwordHash: await hashPassword(demoPassword),
      });
    }
  }

  const run = db.transaction(() => {
    const insertUser = db.prepare(`
      INSERT OR IGNORE INTO users (
        full_name, email, password_hash, role, department, job_title, is_active, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, 1, 1)
    `);
    const upgradeUserHash = db.prepare(
      'UPDATE users SET password_hash = ? WHERE id = ? AND password_hash = ?'
    );

    let upgradedUsers = 0;
    for (const item of preparedUsers) {
      if (item.action === 'insert') {
        insertUser.run(
          item.user.fullName,
          item.user.email,
          item.passwordHash,
          item.user.role,
          item.user.department,
          item.user.jobTitle
        );
      } else if (item.action === 'upgrade_hash') {
        upgradedUsers += upgradeUserHash.run(
          item.passwordHash,
          item.id,
          LEGACY_PASSWORD_PLACEHOLDER
        ).changes;
      }
    }

    const userByEmail = new Map(
      db
        .prepare('SELECT id, email FROM users')
        .all()
        .map((row) => [row.email, row.id])
    );

    const existingTickets = new Set(
      db
        .prepare('SELECT ticket_number AS ticketNumber FROM incidents')
        .all()
        .map((row) => row.ticketNumber)
    );

    const insertIncident = db.prepare(`
      INSERT OR IGNORE INTO incidents (
        ticket_number, title, description, category, priority, impact, urgency,
        status, requester_id, assignee_id, is_demo, sla_due_at, resolved_at, closed_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
    `);

    const insertComment = db.prepare(`
      INSERT INTO incident_comments (incident_id, author_id, body, is_internal, created_at)
      VALUES (?, ?, ?, 0, ?)
    `);

    const insertAudit = db.prepare(`
      INSERT INTO incident_audit_logs (
        incident_id, actor_id, action, field_name, old_value, new_value, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    let insertedIncidents = 0;

    for (const inc of DEMO_INCIDENTS) {
      if (existingTickets.has(inc.ticketNumber)) continue;
      const requesterId = userByEmail.get(inc.requesterEmail);
      if (!requesterId) continue;

      const assigneeId = inc.assigneeEmail ? userByEmail.get(inc.assigneeEmail) ?? null : null;
      const createdAt = hoursOffsetIso(BASE_SEED_DATE, inc.createdOffsetHours);
      const slaDueAt = hoursOffsetIso(
        BASE_SEED_DATE,
        inc.createdOffsetHours + SLA_HOURS_BY_PRIORITY[inc.priority]
      );
      const resolvedAt =
        inc.resolvedOffsetHours !== undefined
          ? hoursOffsetIso(BASE_SEED_DATE, inc.resolvedOffsetHours)
          : null;
      const closedAt =
        inc.closedOffsetHours !== undefined
          ? hoursOffsetIso(BASE_SEED_DATE, inc.closedOffsetHours)
          : null;
      const updatedAt = closedAt || resolvedAt || createdAt;

      const result = insertIncident.run(
        inc.ticketNumber,
        inc.title,
        inc.description,
        inc.category,
        inc.priority,
        inc.impact,
        inc.urgency,
        inc.status,
        requesterId,
        assigneeId,
        slaDueAt,
        resolvedAt,
        closedAt,
        createdAt,
        updatedAt
      );

      // Only add initial comments/audit logs if this incident was newly inserted
      if (result.changes > 0) {
        insertedIncidents += 1;
        const incidentId = result.lastInsertRowid;

        insertAudit.run(incidentId, requesterId, 'created', null, null, inc.status, createdAt);

        if (assigneeId) {
          insertAudit.run(
            incidentId,
            assigneeId,
            'assigned',
            'assignee_id',
            null,
            String(assigneeId),
            createdAt
          );
        }

        if (inc.initialComment) {
          const authorId = assigneeId || requesterId;
          insertComment.run(incidentId, authorId, inc.initialComment, updatedAt);
        }
      }
    }

    return {
      seededUsers: usersToSeed.length,
      upgradedUsers,
      insertedIncidents,
      totalDemoIncidents: DEMO_INCIDENTS.length,
    };
  });

  return run();
}

/**
 * Deterministically and idempotently upserts Microsoft 365 Knowledge Base articles.
 * Never deletes or resets existing users, incidents, comments, audit logs, or sessions.
 */
export function seedKnowledgeBase(db) {
  const run = db.transaction(() => {
    const upsertArticle = db.prepare(`
      INSERT INTO kb_articles (
        article_code,
        platform,
        title,
        problem_description,
        confirmed_facts_json,
        symptoms_json,
        possible_causes_json,
        diagnostic_questions_json,
        prerequisites_json,
        troubleshooting_steps_json,
        expected_outcome,
        resolution_verification,
        escalation_conditions_json,
        support_level,
        required_permissions,
        applicable_clients_json,
        official_references_json,
        last_reviewed_at,
        verification_status,
        internal_procedures_json,
        internal_escalation_note,
        requester_visible,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
      ON CONFLICT(article_code) DO UPDATE SET
        platform = excluded.platform,
        title = excluded.title,
        problem_description = excluded.problem_description,
        confirmed_facts_json = excluded.confirmed_facts_json,
        symptoms_json = excluded.symptoms_json,
        possible_causes_json = excluded.possible_causes_json,
        diagnostic_questions_json = excluded.diagnostic_questions_json,
        prerequisites_json = excluded.prerequisites_json,
        troubleshooting_steps_json = excluded.troubleshooting_steps_json,
        expected_outcome = excluded.expected_outcome,
        resolution_verification = excluded.resolution_verification,
        escalation_conditions_json = excluded.escalation_conditions_json,
        support_level = excluded.support_level,
        required_permissions = excluded.required_permissions,
        applicable_clients_json = excluded.applicable_clients_json,
        official_references_json = excluded.official_references_json,
        last_reviewed_at = excluded.last_reviewed_at,
        verification_status = excluded.verification_status,
        internal_procedures_json = excluded.internal_procedures_json,
        internal_escalation_note = excluded.internal_escalation_note,
        requester_visible = excluded.requester_visible,
        updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
    `);

    for (const article of KB_ARTICLES) {
      upsertArticle.run(
        article.articleCode,
        article.platform,
        article.title,
        article.problemDescription,
        JSON.stringify(article.confirmedFacts || []),
        JSON.stringify(article.symptoms || []),
        JSON.stringify(article.possibleCauses || []),
        JSON.stringify(article.diagnosticQuestions || []),
        JSON.stringify(article.prerequisites || []),
        JSON.stringify(article.troubleshootingSteps || []),
        article.expectedOutcome,
        article.resolutionVerification,
        JSON.stringify(article.escalationConditions || []),
        article.supportLevel,
        article.requiredPermissions,
        JSON.stringify(article.applicableClients || []),
        JSON.stringify(article.officialReferences || []),
        article.lastReviewedAt,
        article.verificationStatus,
        JSON.stringify(article.internalProcedures || []),
        article.internalEscalationNote || null,
        article.requesterVisible === 0 ? 0 : 1
      );
    }

    const totalRow = db.prepare('SELECT COUNT(*) AS total FROM kb_articles').get();
    return {
      upsertedArticles: KB_ARTICLES.length,
      totalKbArticles: totalRow?.total ?? 0,
    };
  });

  return run();
}

/**
 * Deterministically and idempotently seeds the 12 simulated Microsoft 365 support scenarios
 * into `m365_scenarios` and creates corresponding simulated incidents (`SIM-1001`..`SIM-1012`)
 * without overwriting existing user or simulated records.
 */
export function seedM365Scenarios(db) {
  const run = db.transaction(() => {
    const upsertScenario = db.prepare(`
      INSERT INTO m365_scenarios (
        scenario_code, platform, title, user_reported_problem, symptoms_json,
        business_impact, urgency, suggested_priority, applicable_article_code,
        initial_evidence_json, expected_investigation_path_json, expected_outcome,
        required_permission_level, verification_criteria, is_simulated, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
      ON CONFLICT(scenario_code) DO UPDATE SET
        platform = excluded.platform,
        title = excluded.title,
        user_reported_problem = excluded.user_reported_problem,
        symptoms_json = excluded.symptoms_json,
        business_impact = excluded.business_impact,
        urgency = excluded.urgency,
        suggested_priority = excluded.suggested_priority,
        applicable_article_code = excluded.applicable_article_code,
        initial_evidence_json = excluded.initial_evidence_json,
        expected_investigation_path_json = excluded.expected_investigation_path_json,
        expected_outcome = excluded.expected_outcome,
        required_permission_level = excluded.required_permission_level,
        verification_criteria = excluded.verification_criteria,
        updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
    `);

    const userByEmail = new Map(
      db
        .prepare('SELECT id, email FROM users')
        .all()
        .map((row) => [row.email.toLowerCase(), row.id])
    );

    const existingTicketNumbers = new Set(
      db
        .prepare('SELECT ticket_number AS ticketNumber FROM incidents')
        .all()
        .map((row) => row.ticketNumber)
    );

    const insertSimIncident = db.prepare(`
      INSERT OR IGNORE INTO incidents (
        ticket_number, title, description, category, priority, impact, urgency,
        status, requester_id, assignee_id, is_demo, is_simulated, m365_platform, scenario_ref,
        sla_due_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?, ?, ?, ?)
    `);

    const insertAudit = db.prepare(`
      INSERT INTO incident_audit_logs (
        incident_id, actor_id, action, field_name, old_value, new_value, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertTriage = db.prepare(`
      INSERT OR IGNORE INTO incident_triage (
        incident_id, affected_platform, affected_user_scope, affected_user_count,
        business_impact, urgency, suggested_priority, priority_confirmed,
        client_type, operating_system, error_message, web_app_works,
        connectivity_available, reproducible, recent_changes, evidence_source,
        diagnostic_notes, updated_by_user_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 'simulated', ?, ?, ?, ?)
    `);

    let insertedSimulatedIncidents = 0;

    for (const scn of M365_SIMULATED_SCENARIOS) {
      upsertScenario.run(
        scn.scenarioCode,
        scn.platform,
        scn.title,
        scn.userReportedProblem,
        JSON.stringify(scn.symptoms),
        scn.businessImpact,
        scn.urgency,
        scn.suggestedPriority,
        scn.applicableArticleCode,
        JSON.stringify(scn.initialEvidence),
        JSON.stringify(scn.expectedInvestigationPath),
        scn.expectedOutcome,
        scn.requiredPermissionLevel,
        scn.verificationCriteria
      );

      if (!existingTicketNumbers.has(scn.ticketNumber)) {
        const requesterId = userByEmail.get(scn.requesterEmail.toLowerCase());
        if (!requesterId) continue;
        const assigneeId = scn.assigneeEmail
          ? userByEmail.get(scn.assigneeEmail.toLowerCase()) ?? null
          : null;

        const createdAt = hoursOffsetIso(BASE_SEED_DATE, scn.createdOffsetHours + 200);
        const slaDueAt = hoursOffsetIso(
          BASE_SEED_DATE,
          scn.createdOffsetHours + 200 + SLA_HOURS_BY_PRIORITY[scn.suggestedPriority]
        );

        const description = `${scn.userReportedProblem}\n\n[Simulated Support Scenario: ${scn.scenarioCode}]`;
        const result = insertSimIncident.run(
          scn.ticketNumber,
          scn.title,
          description,
          scn.category,
          scn.suggestedPriority,
          scn.businessImpact,
          scn.urgency,
          scn.status,
          requesterId,
          assigneeId,
          scn.platform,
          scn.scenarioCode,
          slaDueAt,
          createdAt,
          createdAt
        );

        if (result.changes > 0) {
          insertedSimulatedIncidents += 1;
          const incidentId = result.lastInsertRowid;

          insertAudit.run(incidentId, requesterId, 'created', null, null, scn.status, createdAt);
          if (assigneeId) {
            insertAudit.run(
              incidentId,
              assigneeId,
              'assigned',
              'assignee_id',
              null,
              String(assigneeId),
              createdAt
            );
          }

          const ev = scn.initialEvidence;
          insertTriage.run(
            incidentId,
            scn.platform,
            ev.affectedUserScope || 'single_user',
            ev.affectedUserCount ?? 1,
            scn.businessImpact,
            scn.urgency,
            scn.suggestedPriority,
            ev.clientType || null,
            ev.operatingSystem || null,
            ev.errorMessage || null,
            ev.webAppWorks || 'not_tested',
            ev.connectivityAvailable || 'not_tested',
            ev.reproducible || 'not_tested',
            ev.recentChanges || null,
            ev.diagnosticNotes || null,
            assigneeId || requesterId,
            createdAt,
            createdAt
          );
        }
      } else {
        const existingSim = db
          .prepare('SELECT id, requester_id AS requesterId, assignee_id AS assigneeId, created_at AS createdAt FROM incidents WHERE ticket_number = ? AND is_simulated = 1 AND scenario_ref = ?')
          .get(scn.ticketNumber, scn.scenarioCode);
        if (existingSim) {
          const ev = scn.initialEvidence;
          insertTriage.run(
            existingSim.id,
            scn.platform,
            ev.affectedUserScope || 'single_user',
            ev.affectedUserCount ?? 1,
            scn.businessImpact,
            scn.urgency,
            scn.suggestedPriority,
            ev.clientType || null,
            ev.operatingSystem || null,
            ev.errorMessage || null,
            ev.webAppWorks || 'not_tested',
            ev.connectivityAvailable || 'not_tested',
            ev.reproducible || 'not_tested',
            ev.recentChanges || null,
            ev.diagnosticNotes || null,
            existingSim.assigneeId || existingSim.requesterId,
            existingSim.createdAt,
            existingSim.createdAt
          );
        }
      }
    }

    const totalScenarios = db.prepare('SELECT COUNT(*) AS total FROM m365_scenarios').get()?.total ?? 0;
    return {
      upsertedScenarios: M365_SIMULATED_SCENARIOS.length,
      totalScenarios,
      insertedSimulatedIncidents,
    };
  });

  return run();
}

const isMainModule =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
  const db = initDatabase();
  const kbSummary = seedKnowledgeBase(db);
  seedDemoData(db)
    .then((summary) => {
      const scenarioSummary = seedM365Scenarios(db);
      console.log('ResolveHub demo seed completed:', {
        ...summary,
        ...kbSummary,
        ...scenarioSummary,
      });
      closeDb();
    })
    .catch((err) => {
      console.error('ResolveHub demo seed failed:', err.message);
      closeDb();
      process.exit(1);
    });
}
