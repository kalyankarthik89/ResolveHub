import { AlertTriangle, X } from 'lucide-react';
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility';

export function ConfirmArchiveDialog({
  incident,
  isOpen,
  isSubmitting,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useDialogAccessibility(Boolean(isOpen && incident), onCancel);

  if (!isOpen || !incident) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="modal-card modal-card--sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="archive-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="archive-dialog-title" className="modal-title">
            Archive Incident {incident.ticketNumber}?
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
            <AlertTriangle size={20} color="#b45309" style={{ flexShrink: 0 }} aria-hidden="true" />
            <div>
              <p style={{ fontWeight: 500, color: 'var(--color-slate-900)' }}>
                {incident.title}
              </p>
              <p style={{ fontSize: '13px', color: 'var(--color-slate-600)', marginTop: '6px' }}>
                Per ResolveHub&apos;s data-retention policy, archiving removes this ticket from
                active service desk queues while preserving its comment thread and audit trail in
                SQLite.
              </p>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Archiving...' : 'Confirm Archive'}
          </button>
        </div>
      </div>
    </div>
  );
}
