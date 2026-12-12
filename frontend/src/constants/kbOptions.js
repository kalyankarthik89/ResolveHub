export const KB_PLATFORMS = [
  'Microsoft Teams',
  'SharePoint',
  'Microsoft Outlook',
  'Microsoft OneDrive',
  'Microsoft 365 & Entra ID',
];

export const KB_SUPPORT_LEVELS = [
  { value: 'Self-Service', label: 'Self-Service', variant: 'success' },
  { value: 'L1', label: 'L1 Service Desk', variant: 'info' },
  { value: 'L2', label: 'L2 Specialist', variant: 'warning' },
];

export const TRIAGE_PLATFORMS = [...KB_PLATFORMS, 'Other'];

export const TRIAGE_USER_SCOPES = [
  { value: 'single_user', label: 'Single User' },
  { value: 'multiple_users', label: 'Multiple Users' },
  { value: 'department', label: 'Department' },
  { value: 'organization', label: 'Organization-Wide' },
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

export const TRIAGE_WEB_WORKS_OPTIONS = [
  { value: 'yes', label: 'Yes — Web app works' },
  { value: 'no', label: 'No — Web app also fails' },
  { value: 'not_tested', label: 'Not Tested Yet' },
  { value: 'not_applicable', label: 'Not Applicable' },
];

export const TRIAGE_CONNECTIVITY_OPTIONS = [
  { value: 'yes', label: 'Yes — Connectivity available' },
  { value: 'intermittent', label: 'Intermittent / VPN-dependent' },
  { value: 'no', label: 'No — Offline / Blocked' },
  { value: 'not_tested', label: 'Not Tested Yet' },
];

export const TRIAGE_REPRODUCIBILITY_OPTIONS = [
  { value: 'always', label: 'Always reproducible' },
  { value: 'intermittent', label: 'Intermittent' },
  { value: 'unable', label: 'Unable to reproduce' },
  { value: 'not_tested', label: 'Not Tested Yet' },
];

export const TRIAGE_EVIDENCE_SOURCES = [
  { value: 'user_reported', label: 'User-Reported Evidence' },
  { value: 'agent_observation', label: 'Agent Observation' },
  { value: 'simulated', label: 'Simulated Scenario Evidence' },
];

export const ESCALATION_DESTINATIONS = [
  'Microsoft Teams support',
  'SharePoint and OneDrive support',
  'Exchange Online support',
  'Identity and access management',
  'Network support',
  'Microsoft 365 service administrator',
];

export const RESOLUTION_CAUSE_TYPES = [
  { value: 'root_cause_confirmed', label: 'Root Cause Confirmed' },
  { value: 'suspected_cause', label: 'Suspected Cause (Not Fully Confirmed)' },
];

export const RESOLUTION_USER_CONFIRMATION_OPTIONS = [
  { value: 'confirmed_by_user', label: 'Confirmed by User' },
  { value: 'verified_by_agent', label: 'Verified by Agent' },
  { value: 'pending_user_confirmation', label: 'Pending User Confirmation' },
  { value: 'not_applicable', label: 'Not Applicable' },
];

export const RESOLUTION_OUTCOME_OPTIONS = [
  { value: 'resolved', label: 'Resolved' },
  { value: 'workaround_provided', label: 'Workaround Provided' },
  { value: 'escalated_externally_simulated', label: 'Escalated (Simulated L2 Handoff)' },
  { value: 'no_repro', label: 'Could Not Reproduce' },
];

export const RUNBOOK_HELPFULNESS_OPTIONS = [
  { value: 'helpful', label: 'Helpful' },
  { value: 'partially_helpful', label: 'Partially Helpful' },
  { value: 'not_helpful', label: 'Not Helpful' },
  { value: 'not_used', label: 'Runbook Not Used' },
];

export const PRIORITY_MATRIX = {
  enterprise: { high: 'critical', medium: 'high', low: 'medium' },
  department: { high: 'high', medium: 'medium', low: 'low' },
  individual: { high: 'medium', medium: 'low', low: 'low' },
};

export function calculateSuggestedPriority(impact, urgency) {
  return PRIORITY_MATRIX[impact]?.[urgency] || 'medium';
}

export function getSupportLevelMeta(level) {
  return (
    KB_SUPPORT_LEVELS.find((item) => item.value === level) || {
      value: level,
      label: level,
      variant: 'neutral',
    }
  );
}

export function getVerificationMeta(status) {
  if (status === 'locally-tested') {
    return { label: 'Locally Tested', variant: 'success' };
  }
  if (status === 'simulated') {
    return { label: 'Simulated', variant: 'warning' };
  }
  return { label: 'Documentation-Based', variant: 'info' };
}
