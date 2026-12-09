import './StatusBadge.css';

export function StatusBadge({ variant = 'neutral', showDot = false, children }) {
  return (
    <span className={`status-badge status-badge--${variant}`}>
      {showDot && <span className="status-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}
