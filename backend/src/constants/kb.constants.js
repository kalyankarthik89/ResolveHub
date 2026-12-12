export const KB_PLATFORMS = [
  'Microsoft Teams',
  'SharePoint',
  'Microsoft Outlook',
  'Microsoft OneDrive',
  'Microsoft 365 & Entra ID',
];

export const KB_SUPPORT_LEVELS = ['Self-Service', 'L1', 'L2'];

export const KB_VERIFICATION_STATUSES = [
  'documentation-based',
  'locally-tested',
  'simulated',
];

export const TRIAGE_PLATFORMS = [...KB_PLATFORMS, 'Other'];

export const TRIAGE_USER_SCOPES = [
  'single_user',
  'multiple_users',
  'department',
  'organization',
];

export const TRIAGE_CLIENT_TYPES = [
  'Desktop App',
  'Web Browser',
  'Mobile App',
  'Multiple Clients',
  'Other',
];

export const TRIAGE_OPERATING_SYSTEMS = [
  'Windows',
  'macOS',
  'iOS',
  'Android',
  'Web / Cross-Platform',
  'Mixed',
];

export const TRIAGE_WEB_WORKS_OPTIONS = ['yes', 'no', 'not_tested', 'not_applicable'];

export const TRIAGE_CONNECTIVITY_OPTIONS = ['yes', 'no', 'intermittent', 'not_tested'];

export const TRIAGE_REPRODUCIBILITY_OPTIONS = ['always', 'intermittent', 'unable', 'not_tested'];

export const TRIAGE_EVIDENCE_SOURCES = ['user_reported', 'simulated', 'agent_observation'];

export const DIAGNOSTIC_STEP_STATUSES = ['pending', 'completed', 'not_applicable'];

export const DIAGNOSTIC_SESSION_STATUSES = ['in_progress', 'completed', 'escalated'];

export const ESCALATION_DESTINATIONS = [
  'Microsoft Teams support',
  'SharePoint and OneDrive support',
  'Exchange Online support',
  'Identity and access management',
  'Network support',
  'Microsoft 365 service administrator',
];

export const RESOLUTION_CAUSE_TYPES = ['root_cause_confirmed', 'suspected_cause'];

export const RESOLUTION_USER_CONFIRMATION_STATUSES = [
  'confirmed_by_user',
  'pending_user_confirmation',
  'verified_by_agent',
  'not_applicable',
];

export const RESOLUTION_FINAL_OUTCOMES = [
  'resolved',
  'workaround_provided',
  'escalated_externally_simulated',
  'no_repro',
];

export const RUNBOOK_HELPFULNESS_OPTIONS = [
  'helpful',
  'partially_helpful',
  'not_helpful',
  'not_used',
];
