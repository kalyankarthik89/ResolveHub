import { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { formatDateTime } from '../../constants/incidentOptions';
import {
  RESOLUTION_CAUSE_TYPES,
  RESOLUTION_OUTCOME_OPTIONS,
  RESOLUTION_USER_CONFIRMATION_OPTIONS,
  RUNBOOK_HELPFULNESS_OPTIONS,
} from '../../constants/kbOptions';
import { fetchIncidentResolution, saveIncidentResolution } from '../../services/apiClient';
import { StatusBadge } from '../ui/StatusBadge';

export function IncidentResolutionPanel({
  incident,
  canEdit,
  isStaff,
  onIncidentChanged,
  onToast,
}) {
  const [resolution, setResolution] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    causeType: 'root_cause_confirmed',
    causeSummary: '',
    stepsPerformed: '',
    resolutionAction: '',
    verificationMethod: '',
    userConfirmationStatus: 'confirmed_by_user',
    finalOutcome: 'resolved',
    runbookHelpfulness: 'helpful',
    markIncidentResolved: true,
  });

  useEffect(() => {
    if (!incident?.id) return undefined;
    const controller = new AbortController();
    setIsLoading(true);
    setError('');

    fetchIncidentResolution(incident.id, controller.signal)
      .then((res) => {
        const data = res?.data || null;
        setResolution(data);
        if (data && isStaff) {
          setForm({
            causeType: data.causeType || 'root_cause_confirmed',
            causeSummary: data.causeSummary || '',
            stepsPerformed: data.stepsPerformed || '',
            resolutionAction: data.resolutionAction || '',
            verificationMethod: data.verificationMethod || '',
            userConfirmationStatus: data.userConfirmationStatus || 'confirmed_by_user',
            finalOutcome: data.finalOutcome || 'resolved',
            runbookHelpfulness: data.runbookHelpfulness || 'helpful',
            markIncidentResolved: false,
          });
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load resolution verification record.');
        }
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [incident?.id, isStaff]);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    try {
      const res = await saveIncidentResolution(incident.id, form);
      setResolution(res.data);
      onToast?.('success', 'Resolution verification and audit record saved.');
      await onIncidentChanged?.(incident.id);
    } catch (err) {
      setError(err.message || 'Failed to save resolution verification.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="page-stack" aria-busy="true" aria-label="Loading resolution verification">
        <div className="skeleton-row" />
        <div className="skeleton-row" />
      </div>
    );
  }

  if (!isStaff) {
    if (!resolution) {
      return (
        <p style={{ fontSize: '13px', color: 'var(--color-slate-500)' }}>
          No resolution verification record has been published for this incident yet.
        </p>
      );
    }
    return (
      <section className="m365-section-card">
        <div className="m365-section-header">
          <h3 className="m365-section-title">
            <CheckCircle2 size={15} aria-hidden="true" />
            Resolution Verification Summary
          </h3>
          <StatusBadge variant="success">{resolution.finalOutcome.replace(/_/g, ' ')}</StatusBadge>
        </div>
        <div className="page-stack" style={{ gap: '8px', fontSize: '13px' }}>
          <div>
            <strong>Cause ({resolution.causeType === 'root_cause_confirmed' ? 'Confirmed' : 'Suspected'}):</strong>{' '}
            {resolution.causeSummary}
          </div>
          <div>
            <strong>Resolution Action:</strong> {resolution.resolutionAction}
          </div>
          <div>
            <strong>Verification Method:</strong> {resolution.verificationMethod}
          </div>
          <div>
            <strong>User Confirmation:</strong> {resolution.userConfirmationStatus.replace(/_/g, ' ')}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-slate-500)' }}>
            Recorded {formatDateTime(resolution.recordedAt)}
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="page-stack">
      {error && (
        <div className="error-callout" role="alert">
          {error}
        </div>
      )}

      {resolution && (
        <section className="m365-section-card m365-section-card--subtle">
          <div className="m365-section-header">
            <span className="m365-section-title">
              <CheckCircle2 size={15} aria-hidden="true" />
              Latest Recorded Verification
            </span>
            <span style={{ fontSize: '12px', color: 'var(--color-slate-500)' }}>
              Recorded by {resolution.recordedByName} · {formatDateTime(resolution.updatedAt)}
            </span>
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--color-slate-700)' }}>
            <strong>Outcome:</strong> {resolution.finalOutcome.replace(/_/g, ' ')} ·{' '}
            <strong>User Confirmation:</strong>{' '}
            {resolution.userConfirmationStatus.replace(/_/g, ' ')}
            {resolution.runbookHelpfulness && (
              <>
                {' '}
                · <strong>Runbook Helpfulness:</strong>{' '}
                {resolution.runbookHelpfulness.replace(/_/g, ' ')}
              </>
            )}
          </div>
        </section>
      )}

      {canEdit && (
        <form onSubmit={handleSubmit} className="m365-section-card">
          <h3 className="m365-section-title">Record Resolution &amp; Verification</h3>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="res-cause-type" className="form-field__label">
                Cause Determination *
              </label>
              <select
                id="res-cause-type"
                className="form-control"
                value={form.causeType}
                onChange={(e) => setForm({ ...form, causeType: e.target.value })}
              >
                {RESOLUTION_CAUSE_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="res-outcome" className="form-field__label">
                Final Outcome *
              </label>
              <select
                id="res-outcome"
                className="form-control"
                value={form.finalOutcome}
                onChange={(e) => setForm({ ...form, finalOutcome: e.target.value })}
              >
                {RESOLUTION_OUTCOME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="res-user-confirm" className="form-field__label">
                User Confirmation Status *
              </label>
              <select
                id="res-user-confirm"
                className="form-control"
                value={form.userConfirmationStatus}
                onChange={(e) => setForm({ ...form, userConfirmationStatus: e.target.value })}
              >
                {RESOLUTION_USER_CONFIRMATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="res-helpfulness" className="form-field__label">
                Runbook Helpfulness
              </label>
              <select
                id="res-helpfulness"
                className="form-control"
                value={form.runbookHelpfulness}
                onChange={(e) => setForm({ ...form, runbookHelpfulness: e.target.value })}
              >
                {RUNBOOK_HELPFULNESS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="res-cause-summary" className="form-field__label">
              Root / Suspected Cause Summary *
            </label>
            <textarea
              id="res-cause-summary"
              className="form-control"
              required
              placeholder="Explain confirmed root cause or suspected cause if not fully confirmed..."
              value={form.causeSummary}
              onChange={(e) => setForm({ ...form, causeSummary: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="res-steps" className="form-field__label">
              Troubleshooting Steps Performed *
            </label>
            <textarea
              id="res-steps"
              className="form-control"
              required
              placeholder="List the diagnostic checks and client/service isolations executed..."
              value={form.stepsPerformed}
              onChange={(e) => setForm({ ...form, stepsPerformed: e.target.value })}
            />
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="res-action" className="form-field__label">
                Resolution Action *
              </label>
              <textarea
                id="res-action"
                className="form-control"
                required
                placeholder="Action that restored service..."
                value={form.resolutionAction}
                onChange={(e) => setForm({ ...form, resolutionAction: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="res-verification" className="form-field__label">
                Verification Method *
              </label>
              <textarea
                id="res-verification"
                className="form-control"
                required
                placeholder="How resolution was verified (e.g., Teams test call, OWA test email)..."
                value={form.verificationMethod}
                onChange={(e) => setForm({ ...form, verificationMethod: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            {incident.status !== 'resolved' && incident.status !== 'closed' ? (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--color-slate-700)' }}>
                <input
                  type="checkbox"
                  checked={form.markIncidentResolved}
                  onChange={(e) =>
                    setForm({ ...form, markIncidentResolved: e.target.checked })
                  }
                />
                Transition incident status to Resolved atomically
              </label>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--color-slate-500)' }}>
                Incident status is already {incident.status}.
              </span>
            )}

            <button type="submit" className="btn btn-primary btn-sm" disabled={isSaving}>
              <Save size={13} aria-hidden="true" />
              {isSaving ? 'Saving Verification...' : 'Save Resolution Verification'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
