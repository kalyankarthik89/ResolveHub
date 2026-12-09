export const PRIORITY_OPTIONS = [
  { value: 'critical', label: 'Critical', variant: 'danger' },
  { value: 'high', label: 'High', variant: 'warning' },
  { value: 'medium', label: 'Medium', variant: 'info' },
  { value: 'low', label: 'Low', variant: 'neutral' },
];

export const STATUS_OPTIONS = [
  { value: 'open', label: 'Open', variant: 'info' },
  { value: 'in_progress', label: 'In Progress', variant: 'warning' },
  { value: 'resolved', label: 'Resolved', variant: 'success' },
  { value: 'closed', label: 'Closed', variant: 'neutral' },
];

export const CATEGORY_OPTIONS = [
  { value: 'network', label: 'Network' },
  { value: 'vpn', label: 'VPN' },
  { value: 'hardware', label: 'Hardware' },
  { value: 'software', label: 'Software' },
  { value: 'access', label: 'Access' },
  { value: 'security', label: 'Security' },
  { value: 'cloud', label: 'Cloud' },
  { value: 'other', label: 'Other' },
];

export const IMPACT_OPTIONS = [
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'department', label: 'Department' },
  { value: 'individual', label: 'Individual' },
];

export const URGENCY_OPTIONS = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const ALLOWED_STATUS_TRANSITIONS = {
  open: ['open', 'in_progress', 'resolved', 'closed'],
  in_progress: ['open', 'in_progress', 'resolved', 'closed'],
  resolved: ['in_progress', 'resolved', 'closed'],
  closed: ['in_progress', 'closed'],
};

export const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Created Date' },
  { value: 'updatedAt', label: 'Last Updated' },
  { value: 'priority', label: 'Priority' },
  { value: 'status', label: 'Status' },
  { value: 'ticketNumber', label: 'Ticket #' },
  { value: 'title', label: 'Subject' },
];

export function getOptionMeta(options, value) {
  return options.find((opt) => opt.value === value) || { value, label: value, variant: 'neutral' };
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getSlaStatusInfo(incident, referenceNowMs = Date.now()) {
  if (!incident?.slaDueAt) {
    return { label: 'No SLA', variant: 'neutral' };
  }

  const dueMs = Date.parse(incident.slaDueAt);
  if (Number.isNaN(dueMs)) {
    return { label: 'No SLA', variant: 'neutral' };
  }

  if (incident.status === 'resolved' || incident.status === 'closed') {
    const completedIso = incident.resolvedAt || incident.closedAt;
    const completedMs = completedIso ? Date.parse(completedIso) : NaN;
    if (!Number.isNaN(completedMs)) {
      return completedMs <= dueMs
        ? { label: 'Met SLA', variant: 'success' }
        : { label: 'Missed SLA', variant: 'warning' };
    }
    return { label: 'Completed', variant: 'neutral' };
  }

  const diffMs = dueMs - referenceNowMs;
  const absMinutes = Math.max(1, Math.round(Math.abs(diffMs) / 60_000));
  const hours = Math.floor(absMinutes / 60);
  const mins = absMinutes % 60;

  if (diffMs < 0) {
    const duration = hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : `${hours}h ${mins}m`;
    return { label: `Overdue ${duration}`, variant: 'danger' };
  }

  if (hours < 24) {
    return { label: `Due in ${hours}h ${mins}m`, variant: 'warning' };
  }

  const days = Math.floor(hours / 24);
  return { label: `Due in ${days}d ${hours % 24}h`, variant: 'info' };
}
