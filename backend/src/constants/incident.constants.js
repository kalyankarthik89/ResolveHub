export const INCIDENT_PRIORITIES = ['critical', 'high', 'medium', 'low'];

export const INCIDENT_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

export const INCIDENT_CATEGORIES = [
  'network',
  'vpn',
  'hardware',
  'software',
  'access',
  'security',
  'cloud',
  'other',
];

export const INCIDENT_IMPACTS = ['enterprise', 'department', 'individual'];

export const INCIDENT_URGENCIES = ['high', 'medium', 'low'];

export const ALLOWED_STATUS_TRANSITIONS = {
  open: ['open', 'in_progress', 'resolved', 'closed'],
  in_progress: ['open', 'in_progress', 'resolved', 'closed'],
  resolved: ['in_progress', 'resolved', 'closed'],
  closed: ['in_progress', 'closed'],
};

export const SLA_HOURS_BY_PRIORITY = {
  critical: 4,
  high: 8,
  medium: 24,
  low: 72,
};

export const SORT_COLUMN_MAP = {
  createdAt: 'i.created_at',
  updatedAt: 'i.updated_at',
  ticketNumber: 'i.ticket_number',
  title: 'i.title',
  priority:
    "CASE i.priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 END",
  status:
    "CASE i.status WHEN 'open' THEN 1 WHEN 'in_progress' THEN 2 WHEN 'resolved' THEN 3 WHEN 'closed' THEN 4 END",
};

export const PRIORITY_MATRIX = {
  enterprise: { high: 'critical', medium: 'high', low: 'medium' },
  department: { high: 'high', medium: 'medium', low: 'low' },
  individual: { high: 'medium', medium: 'low', low: 'low' },
};
