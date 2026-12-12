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
