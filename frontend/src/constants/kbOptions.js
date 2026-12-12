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
