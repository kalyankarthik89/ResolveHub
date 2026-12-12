-- ResolveHub — SQLite Relational Schema Definition
-- Phase 2: Active relational schema executed by backend/src/db/index.js
-- Foreign key enforcement is enabled per connection via: PRAGMA foreign_keys = ON;

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'requester' CHECK (role IN ('admin', 'agent', 'requester')),
  department TEXT,
  job_title TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS incidents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'other' CHECK (
    category IN ('network', 'vpn', 'hardware', 'software', 'access', 'security', 'cloud', 'other')
  ),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (
    priority IN ('critical', 'high', 'medium', 'low')
  ),
  impact TEXT NOT NULL DEFAULT 'individual' CHECK (
    impact IN ('enterprise', 'department', 'individual')
  ),
  urgency TEXT NOT NULL DEFAULT 'medium' CHECK (
    urgency IN ('high', 'medium', 'low')
  ),
  status TEXT NOT NULL DEFAULT 'open' CHECK (
    status IN ('open', 'in_progress', 'resolved', 'closed')
  ),
  requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  is_simulated INTEGER NOT NULL DEFAULT 0 CHECK (is_simulated IN (0, 1)),
  m365_platform TEXT CHECK (
    m365_platform IS NULL OR m365_platform IN (
      'Microsoft Teams',
      'SharePoint',
      'Microsoft Outlook',
      'Microsoft OneDrive',
      'Microsoft 365 & Entra ID'
    )
  ),
  scenario_ref TEXT,
  sla_due_at TEXT,
  resolved_at TEXT,
  closed_at TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS incident_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  body TEXT NOT NULL,
  is_internal INTEGER NOT NULL DEFAULT 0 CHECK (is_internal IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS incident_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  action TEXT NOT NULL,
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  user_agent TEXT,
  ip_address TEXT,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_priority ON incidents(priority);
CREATE INDEX IF NOT EXISTS idx_incidents_category ON incidents(category);
CREATE INDEX IF NOT EXISTS idx_incidents_assignee ON incidents(assignee_id);
CREATE INDEX IF NOT EXISTS idx_incidents_requester ON incidents(requester_id);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents(created_at);
CREATE INDEX IF NOT EXISTS idx_incidents_archived_at ON incidents(archived_at);
CREATE INDEX IF NOT EXISTS idx_comments_incident_id ON incident_comments(incident_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_incident_id ON incident_audit_logs(incident_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS kb_articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_code TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL CHECK (
    platform IN (
      'Microsoft Teams',
      'SharePoint',
      'Microsoft Outlook',
      'Microsoft OneDrive',
      'Microsoft 365 & Entra ID'
    )
  ),
  title TEXT NOT NULL,
  problem_description TEXT NOT NULL,
  confirmed_facts_json TEXT NOT NULL,
  symptoms_json TEXT NOT NULL,
  possible_causes_json TEXT NOT NULL,
  diagnostic_questions_json TEXT NOT NULL,
  prerequisites_json TEXT NOT NULL,
  troubleshooting_steps_json TEXT NOT NULL,
  expected_outcome TEXT NOT NULL,
  resolution_verification TEXT NOT NULL,
  escalation_conditions_json TEXT NOT NULL,
  support_level TEXT NOT NULL CHECK (support_level IN ('Self-Service', 'L1', 'L2')),
  required_permissions TEXT NOT NULL,
  applicable_clients_json TEXT NOT NULL,
  official_references_json TEXT NOT NULL,
  last_reviewed_at TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (
    verification_status IN ('documentation-based', 'locally-tested', 'simulated')
  ),
  internal_procedures_json TEXT NOT NULL DEFAULT '[]',
  internal_escalation_note TEXT,
  requester_visible INTEGER NOT NULL DEFAULT 1 CHECK (requester_visible IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_kb_articles_platform ON kb_articles(platform);
CREATE INDEX IF NOT EXISTS idx_kb_articles_support_level ON kb_articles(support_level);
CREATE INDEX IF NOT EXISTS idx_kb_articles_requester_visible ON kb_articles(requester_visible);

CREATE TABLE IF NOT EXISTS incident_kb_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  kb_article_id INTEGER NOT NULL REFERENCES kb_articles(id) ON DELETE CASCADE,
  linked_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  link_source TEXT NOT NULL DEFAULT 'manual' CHECK (link_source IN ('manual', 'recommended', 'scenario_seed')),
  match_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (incident_id, kb_article_id)
);

CREATE INDEX IF NOT EXISTS idx_incident_kb_links_incident_id ON incident_kb_links(incident_id);
CREATE INDEX IF NOT EXISTS idx_incident_kb_links_article_id ON incident_kb_links(kb_article_id);

CREATE TABLE IF NOT EXISTS incident_triage (
  incident_id INTEGER PRIMARY KEY REFERENCES incidents(id) ON DELETE CASCADE,
  affected_platform TEXT NOT NULL CHECK (
    affected_platform IN (
      'Microsoft Teams',
      'SharePoint',
      'Microsoft Outlook',
      'Microsoft OneDrive',
      'Microsoft 365 & Entra ID',
      'Other'
    )
  ),
  affected_user_scope TEXT NOT NULL DEFAULT 'single_user' CHECK (
    affected_user_scope IN ('single_user', 'multiple_users', 'department', 'organization')
  ),
  affected_user_count INTEGER CHECK (affected_user_count IS NULL OR affected_user_count >= 1),
  business_impact TEXT NOT NULL CHECK (business_impact IN ('enterprise', 'department', 'individual')),
  urgency TEXT NOT NULL CHECK (urgency IN ('high', 'medium', 'low')),
  suggested_priority TEXT NOT NULL CHECK (suggested_priority IN ('critical', 'high', 'medium', 'low')),
  priority_confirmed INTEGER NOT NULL DEFAULT 0 CHECK (priority_confirmed IN (0, 1)),
  client_type TEXT,
  operating_system TEXT,
  error_message TEXT,
  web_app_works TEXT NOT NULL DEFAULT 'not_tested' CHECK (
    web_app_works IN ('yes', 'no', 'not_tested', 'not_applicable')
  ),
  connectivity_available TEXT NOT NULL DEFAULT 'not_tested' CHECK (
    connectivity_available IN ('yes', 'no', 'intermittent', 'not_tested')
  ),
  reproducible TEXT NOT NULL DEFAULT 'not_tested' CHECK (
    reproducible IN ('always', 'intermittent', 'unable', 'not_tested')
  ),
  recent_changes TEXT,
  evidence_source TEXT NOT NULL DEFAULT 'agent_observation' CHECK (
    evidence_source IN ('user_reported', 'simulated', 'agent_observation')
  ),
  diagnostic_notes TEXT,
  updated_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS incident_diagnostic_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  kb_article_id INTEGER REFERENCES kb_articles(id) ON DELETE SET NULL,
  article_code TEXT NOT NULL,
  article_title_snapshot TEXT NOT NULL,
  started_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'escalated')),
  outcome_summary TEXT,
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (incident_id, article_code)
);

CREATE INDEX IF NOT EXISTS idx_diag_sessions_incident_id ON incident_diagnostic_sessions(incident_id);

CREATE TABLE IF NOT EXISTS incident_diagnostic_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL REFERENCES incident_diagnostic_sessions(id) ON DELETE CASCADE,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  step_key TEXT NOT NULL,
  step_type TEXT NOT NULL CHECK (step_type IN ('diagnostic_question', 'troubleshooting_step')),
  step_title_snapshot TEXT NOT NULL,
  step_order INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'not_applicable')),
  finding_note TEXT,
  na_reason TEXT,
  updated_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (session_id, step_key)
);

CREATE INDEX IF NOT EXISTS idx_diag_steps_session_id ON incident_diagnostic_steps(session_id);

CREATE TABLE IF NOT EXISTS incident_escalations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  escalated_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assigned_agent_snapshot TEXT,
  affected_service TEXT NOT NULL,
  impact TEXT NOT NULL CHECK (impact IN ('enterprise', 'department', 'individual')),
  urgency TEXT NOT NULL CHECK (urgency IN ('high', 'medium', 'low')),
  issue_summary TEXT NOT NULL,
  diagnostic_steps_completed TEXT NOT NULL,
  findings TEXT NOT NULL,
  actions_attempted TEXT NOT NULL,
  remaining_blockers TEXT NOT NULL,
  required_permissions TEXT NOT NULL,
  escalation_destination TEXT NOT NULL CHECK (
    escalation_destination IN (
      'Microsoft Teams support',
      'SharePoint and OneDrive support',
      'Exchange Online support',
      'Identity and access management',
      'Network support',
      'Microsoft 365 service administrator'
    )
  ),
  is_simulated_handoff INTEGER NOT NULL DEFAULT 1 CHECK (is_simulated_handoff IN (1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_escalations_incident_id ON incident_escalations(incident_id);

CREATE TABLE IF NOT EXISTS incident_resolutions (
  incident_id INTEGER PRIMARY KEY REFERENCES incidents(id) ON DELETE CASCADE,
  cause_type TEXT NOT NULL CHECK (cause_type IN ('root_cause_confirmed', 'suspected_cause')),
  cause_summary TEXT NOT NULL,
  steps_performed TEXT NOT NULL,
  resolution_action TEXT NOT NULL,
  verification_method TEXT NOT NULL,
  user_confirmation_status TEXT NOT NULL CHECK (
    user_confirmation_status IN (
      'confirmed_by_user',
      'pending_user_confirmation',
      'verified_by_agent',
      'not_applicable'
    )
  ),
  final_outcome TEXT NOT NULL CHECK (
    final_outcome IN ('resolved', 'workaround_provided', 'escalated_externally_simulated', 'no_repro')
  ),
  runbook_helpfulness TEXT CHECK (
    runbook_helpfulness IS NULL OR runbook_helpfulness IN (
      'helpful',
      'partially_helpful',
      'not_helpful',
      'not_used'
    )
  ),
  recorded_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS m365_scenarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scenario_code TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL CHECK (
    platform IN (
      'Microsoft Teams',
      'SharePoint',
      'Microsoft Outlook',
      'Microsoft OneDrive',
      'Microsoft 365 & Entra ID'
    )
  ),
  title TEXT NOT NULL,
  user_reported_problem TEXT NOT NULL,
  symptoms_json TEXT NOT NULL,
  business_impact TEXT NOT NULL CHECK (business_impact IN ('enterprise', 'department', 'individual')),
  urgency TEXT NOT NULL CHECK (urgency IN ('high', 'medium', 'low')),
  suggested_priority TEXT NOT NULL CHECK (suggested_priority IN ('critical', 'high', 'medium', 'low')),
  applicable_article_code TEXT NOT NULL,
  initial_evidence_json TEXT NOT NULL,
  expected_investigation_path_json TEXT NOT NULL,
  expected_outcome TEXT NOT NULL,
  required_permission_level TEXT NOT NULL,
  verification_criteria TEXT NOT NULL,
  is_simulated INTEGER NOT NULL DEFAULT 1 CHECK (is_simulated IN (1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
