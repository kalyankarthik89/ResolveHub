import { useEffect, useState } from 'react';
import { ArrowUpRight, ShieldAlert } from 'lucide-react';
import {
  IMPACT_OPTIONS,
  URGENCY_OPTIONS,
  formatDateTime,
} from '../../constants/incidentOptions';
import { ESCALATION_DESTINATIONS } from '../../constants/kbOptions';
import {
  createIncidentEscalation,
  fetchIncidentEscalations,
} from '../../services/apiClient';
import { StatusBadge } from '../ui/StatusBadge';

export function IncidentEscalationPanel({ incident, canEdit, onIncidentChanged, onToast }) {
  const [escalations, setEscalations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    affectedService: incident?.m365Platform || 'Microsoft 365',
    impact: incident?.impact || 'individual',
    urgency: incident?.urgency || 'medium',
    escalationDestination: ESCALATION_DESTINATIONS[0],
    issueSummary: '',
    diagnosticStepsCompleted: '',
    findings: '',
    actionsAttempted: '',
    remainingBlockers: '',
    requiredPermissions: '',
  });

  useEffect(() => {
    if (!incident?.id) return undefined;
    const controller = new AbortController();
    setIsLoading(true);
    setError('');

    fetchIncidentEscalations(incident.id, controller.signal)
      .then((res) => {
        setEscalations(res?.data || []);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load escalation handoffs.');
        }
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [incident?.id]);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const res = await createIncidentEscalation(incident.id, form);
      setEscalations((prev) => [res.data, ...prev]);
      setForm((prev) => ({
        ...prev,
        issueSummary: '',
        diagnosticStepsCompleted: '',
        findings: '',
        actionsAttempted: '',
        remainingBlockers: '',
        requiredPermissions: '',
      }));
      onToast?.(
        'success',
        `Simulated escalation handoff recorded for ${form.escalationDestination}.`
      );
      await onIncidentChanged?.(incident.id);
    } catch (err) {
      setError(err.message || 'Failed to record escalation handoff.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="page-stack" aria-busy="true" aria-label="Loading escalation handoffs">
        <div className="skeleton-row" />
        <div className="skeleton-row" />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="prototype-note">
        <strong>Simulated Internal L1-to-L2 Handoff:</strong> Escalation records document internal
        service desk handoffs inside ResolveHub only. They do not transmit external notifications
        to Microsoft or HCLTech.
      </div>

      {error && (
        <div className="error-callout" role="alert">
          {error}
        </div>
      )}

      {canEdit && (
        <form onSubmit={handleSubmit} className="m365-section-card">
          <div className="m365-section-header">
            <h3 className="m365-section-title">
              <ArrowUpRight size={15} aria-hidden="true" />
              Create L1-to-L2 Escalation Handoff ({incident.ticketNumber})
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--color-slate-600)' }}>
              Assigned: {incident.assigneeName || 'Unassigned'}
            </span>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="esc-destination" className="form-field__label">
                Escalation Destination *
              </label>
              <select
                id="esc-destination"
                className="form-control"
                value={form.escalationDestination}
                onChange={(e) => setForm({ ...form, escalationDestination: e.target.value })}
              >
                {ESCALATION_DESTINATIONS.map((dest) => (
                  <option key={dest} value={dest}>
                    {dest}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="esc-service" className="form-field__label">
                Affected Service *
              </label>
              <input
                id="esc-service"
                type="text"
                className="form-control"
                required
                value={form.affectedService}
                onChange={(e) => setForm({ ...form, affectedService: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="esc-impact" className="form-field__label">
                Impact *
              </label>
              <select
                id="esc-impact"
                className="form-control"
                value={form.impact}
                onChange={(e) => setForm({ ...form, impact: e.target.value })}
              >
                {IMPACT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="esc-urgency" className="form-field__label">
                Urgency *
              </label>
              <select
                id="esc-urgency"
                className="form-control"
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
              >
                {URGENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="esc-summary" className="form-field__label">
              Issue Summary *
            </label>
            <textarea
              id="esc-summary"
              className="form-control"
              required
              placeholder="Concise summary of the problem, user impact, and scope..."
              value={form.issueSummary}
              onChange={(e) => setForm({ ...form, issueSummary: e.target.value })}
            />
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="esc-steps" className="form-field__label">
                Diagnostic Steps Completed *
              </label>
              <textarea
                id="esc-steps"
                className="form-control"
                required
                placeholder="e.g., Tested OWA in incognito; verified network & license..."
                value={form.diagnosticStepsCompleted}
                onChange={(e) => setForm({ ...form, diagnosticStepsCompleted: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="esc-findings" className="form-field__label">
                Key Findings *
              </label>
              <textarea
                id="esc-findings"
                className="form-control"
                required
                placeholder="Observed errors, web vs. desktop differences..."
                value={form.findings}
                onChange={(e) => setForm({ ...form, findings: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="esc-actions" className="form-field__label">
                Troubleshooting Actions Attempted *
              </label>
              <textarea
                id="esc-actions"
                className="form-control"
                required
                placeholder="Safe L1 steps already attempted..."
                value={form.actionsAttempted}
                onChange={(e) => setForm({ ...form, actionsAttempted: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="esc-blockers" className="form-field__label">
                Remaining Blockers *
              </label>
              <textarea
                id="esc-blockers"
                className="form-control"
                required
                placeholder="Why L1 cannot resolve without specialist intervention..."
                value={form.remainingBlockers}
                onChange={(e) => setForm({ ...form, remainingBlockers: e.target.value })}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="esc-permissions" className="form-field__label">
              Required Specialist or Administrator Permissions *
            </label>
            <input
              id="esc-permissions"
              type="text"
              className="form-control"
              required
              placeholder="e.g., Exchange Administrator (Send As delegation) or Entra Authentication Admin"
              value={form.requiredPermissions}
              onChange={(e) => setForm({ ...form, requiredPermissions: e.target.value })}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting}>
              <ShieldAlert size={13} aria-hidden="true" />
              {isSubmitting ? 'Submitting Handoff...' : 'Submit Simulated Escalation Handoff'}
            </button>
          </div>
        </form>
      )}

      <section className="m365-section-card" aria-labelledby="esc-history-heading">
        <div className="m365-section-header">
          <h3 id="esc-history-heading" className="m365-section-title">
            Escalation Handoff History ({escalations.length})
          </h3>
        </div>

        {escalations.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-slate-500)' }}>
            No escalations recorded for this incident.
          </p>
        ) : (
          <div className="page-stack">
            {escalations.map((esc) => (
              <div key={esc.id} className="m365-section-card m365-section-card--simulated">
                <div className="m365-section-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <StatusBadge variant="warning">{esc.escalationDestination}</StatusBadge>
                    <StatusBadge variant="neutral">Simulated Handoff</StatusBadge>
                    <span style={{ fontSize: '12px', color: 'var(--color-slate-600)' }}>
                      {esc.affectedService} · {esc.impact}/{esc.urgency}
                    </span>
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--color-slate-500)' }}>
                    {formatDateTime(esc.createdAt)}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--color-slate-800)' }}>
                  <strong>Summary:</strong> {esc.issueSummary}
                </p>
                <div className="grid-2" style={{ gap: '8px', fontSize: '12.5px', color: 'var(--color-slate-700)' }}>
                  <div>
                    <strong>Diagnostic Steps:</strong> {esc.diagnosticStepsCompleted}
                  </div>
                  <div>
                    <strong>Findings:</strong> {esc.findings}
                  </div>
                  <div>
                    <strong>Attempted Actions:</strong> {esc.actionsAttempted}
                  </div>
                  <div>
                    <strong>Remaining Blockers:</strong> {esc.remainingBlockers}
                  </div>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--color-slate-600)' }}>
                  <strong>Required Permissions:</strong> {esc.requiredPermissions} ·{' '}
                  <strong>Escalated By:</strong> {esc.escalatedByName} (Assigned snapshot:{' '}
                  {esc.assignedAgentSnapshot || 'Unassigned'})
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
