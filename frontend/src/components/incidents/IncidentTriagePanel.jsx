import { useEffect, useState } from 'react';
import { Save, SlidersHorizontal } from 'lucide-react';
import {
  IMPACT_OPTIONS,
  PRIORITY_OPTIONS,
  URGENCY_OPTIONS,
  getOptionMeta,
} from '../../constants/incidentOptions';
import {
  TRIAGE_CLIENT_TYPES,
  TRIAGE_CONNECTIVITY_OPTIONS,
  TRIAGE_EVIDENCE_SOURCES,
  TRIAGE_OPERATING_SYSTEMS,
  TRIAGE_PLATFORMS,
  TRIAGE_REPRODUCIBILITY_OPTIONS,
  TRIAGE_USER_SCOPES,
  TRIAGE_WEB_WORKS_OPTIONS,
  calculateSuggestedPriority,
} from '../../constants/kbOptions';
import { fetchIncidentTriage, saveIncidentTriage } from '../../services/apiClient';
import { StatusBadge } from '../ui/StatusBadge';

export function IncidentTriagePanel({ incident, canEdit, onIncidentChanged, onToast }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedTriage, setSavedTriage] = useState(null);

  const [form, setForm] = useState({
    affectedPlatform: incident?.m365Platform || 'Microsoft Teams',
    affectedUserScope: 'single_user',
    affectedUserCount: '1',
    businessImpact: incident?.impact || 'individual',
    urgency: incident?.urgency || 'medium',
    clientType: 'Desktop App',
    operatingSystem: 'Windows',
    errorMessage: '',
    webAppWorks: 'not_tested',
    connectivityAvailable: 'yes',
    reproducible: 'always',
    recentChanges: '',
    evidenceSource: incident?.isSimulated ? 'simulated' : 'agent_observation',
    diagnosticNotes: '',
    confirmSuggestedPriority: false,
  });

  useEffect(() => {
    if (!incident?.id) return undefined;
    const controller = new AbortController();
    setIsLoading(true);
    setError('');

    fetchIncidentTriage(incident.id, controller.signal)
      .then((res) => {
        const t = res?.data?.triage;
        setSavedTriage(t || null);
        if (t) {
          setForm({
            affectedPlatform: t.affectedPlatform || incident.m365Platform || 'Microsoft Teams',
            affectedUserScope: t.affectedUserScope || 'single_user',
            affectedUserCount: t.affectedUserCount ? String(t.affectedUserCount) : '',
            businessImpact: t.businessImpact || incident.impact || 'individual',
            urgency: t.urgency || incident.urgency || 'medium',
            clientType: t.clientType || 'Desktop App',
            operatingSystem: t.operatingSystem || 'Windows',
            errorMessage: t.errorMessage || '',
            webAppWorks: t.webAppWorks || 'not_tested',
            connectivityAvailable: t.connectivityAvailable || 'not_tested',
            reproducible: t.reproducible || 'not_tested',
            recentChanges: t.recentChanges || '',
            evidenceSource: t.evidenceSource || 'agent_observation',
            diagnosticNotes: t.diagnosticNotes || '',
            confirmSuggestedPriority: false,
          });
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load structured triage data.');
        }
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [incident?.id, incident?.impact, incident?.isSimulated, incident?.m365Platform, incident?.urgency]);

  const suggestedPriority = calculateSuggestedPriority(form.businessImpact, form.urgency);
  const suggestedMeta = getOptionMeta(PRIORITY_OPTIONS, suggestedPriority);
  const currentMeta = getOptionMeta(PRIORITY_OPTIONS, incident?.priority);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setError('');

    try {
      const payload = {
        ...form,
        affectedUserCount: form.affectedUserCount ? Number(form.affectedUserCount) : null,
      };
      const res = await saveIncidentTriage(incident.id, payload);
      setSavedTriage(res.data.triage);
      setForm((prev) => ({ ...prev, confirmSuggestedPriority: false }));
      onToast?.(
        'success',
        form.confirmSuggestedPriority
          ? `Triage saved and incident priority confirmed as ${suggestedPriority.toUpperCase()}.`
          : 'Structured triage saved without altering existing incident priority.'
      );
      await onIncidentChanged?.(incident.id);
    } catch (err) {
      setError(err.message || 'Failed to save structured triage.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="page-stack" aria-busy="true" aria-label="Loading structured triage">
        <div className="skeleton-row" />
        <div className="skeleton-row" />
      </div>
    );
  }

  return (
    <div className="page-stack">
      {error && (
        <div className="error-callout" role="alert">
          {error}
        </div>
      )}

      <section className="m365-section-card m365-section-card--subtle">
        <div className="m365-section-header">
          <h3 className="m365-section-title">
            <SlidersHorizontal size={15} aria-hidden="true" />
            Impact &times; Urgency Priority Matrix
          </h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <StatusBadge variant={currentMeta.variant}>
              Current Ticket: {currentMeta.label}
            </StatusBadge>
            <StatusBadge variant={suggestedMeta.variant}>
              Matrix Suggestion: {suggestedMeta.label}
            </StatusBadge>
          </div>
        </div>

        <table className="priority-matrix-table" aria-label="Impact and Urgency Priority Matrix">
          <thead>
            <tr>
              <th>Impact \ Urgency</th>
              <th>High</th>
              <th>Medium</th>
              <th>Low</th>
            </tr>
          </thead>
          <tbody>
            {[
              { key: 'enterprise', label: 'Enterprise', cells: ['critical', 'high', 'medium'] },
              { key: 'department', label: 'Department', cells: ['high', 'medium', 'low'] },
              { key: 'individual', label: 'Individual', cells: ['medium', 'low', 'low'] },
            ].map((row) => (
              <tr key={row.key}>
                <th>{row.label}</th>
                {['high', 'medium', 'low'].map((urg, idx) => {
                  const isActive = form.businessImpact === row.key && form.urgency === urg;
                  return (
                    <td
                      key={urg}
                      className={isActive ? 'priority-matrix-cell--active' : ''}
                    >
                      {row.cells[idx].toUpperCase()}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <form onSubmit={handleSubmit} className="m365-section-card">
        <div className="m365-section-header">
          <h3 className="m365-section-title">Structured Incident Triage</h3>
          {savedTriage && (
            <span style={{ fontSize: '12px', color: 'var(--color-slate-500)' }}>
              Last updated by {savedTriage.updatedByName}
            </span>
          )}
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="triage-platform" className="form-field__label">
              Affected Platform
            </label>
            <select
              id="triage-platform"
              className="form-control"
              disabled={!canEdit}
              value={form.affectedPlatform}
              onChange={(e) => setForm({ ...form, affectedPlatform: e.target.value })}
            >
              {TRIAGE_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-evidence-source" className="form-field__label">
              Evidence Source
            </label>
            <select
              id="triage-evidence-source"
              className="form-control"
              disabled={!canEdit}
              value={form.evidenceSource}
              onChange={(e) => setForm({ ...form, evidenceSource: e.target.value })}
            >
              {TRIAGE_EVIDENCE_SOURCES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-user-scope" className="form-field__label">
              Affected User Scope
            </label>
            <select
              id="triage-user-scope"
              className="form-control"
              disabled={!canEdit}
              value={form.affectedUserScope}
              onChange={(e) => setForm({ ...form, affectedUserScope: e.target.value })}
            >
              {TRIAGE_USER_SCOPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-user-count" className="form-field__label">
              Affected User Count
            </label>
            <input
              id="triage-user-count"
              type="number"
              min="1"
              className="form-control"
              disabled={!canEdit}
              value={form.affectedUserCount}
              onChange={(e) => setForm({ ...form, affectedUserCount: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="triage-impact" className="form-field__label">
              Business Impact
            </label>
            <select
              id="triage-impact"
              className="form-control"
              disabled={!canEdit}
              value={form.businessImpact}
              onChange={(e) => setForm({ ...form, businessImpact: e.target.value })}
            >
              {IMPACT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-urgency" className="form-field__label">
              Urgency
            </label>
            <select
              id="triage-urgency"
              className="form-control"
              disabled={!canEdit}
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

          <div className="form-field">
            <label htmlFor="triage-client-type" className="form-field__label">
              Client Type
            </label>
            <select
              id="triage-client-type"
              className="form-control"
              disabled={!canEdit}
              value={form.clientType}
              onChange={(e) => setForm({ ...form, clientType: e.target.value })}
            >
              {TRIAGE_CLIENT_TYPES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-os" className="form-field__label">
              Operating System
            </label>
            <select
              id="triage-os"
              className="form-control"
              disabled={!canEdit}
              value={form.operatingSystem}
              onChange={(e) => setForm({ ...form, operatingSystem: e.target.value })}
            >
              {TRIAGE_OPERATING_SYSTEMS.map((os) => (
                <option key={os} value={os}>
                  {os}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-web-works" className="form-field__label">
              Web Application Works?
            </label>
            <select
              id="triage-web-works"
              className="form-control"
              disabled={!canEdit}
              value={form.webAppWorks}
              onChange={(e) => setForm({ ...form, webAppWorks: e.target.value })}
            >
              {TRIAGE_WEB_WORKS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-connectivity" className="form-field__label">
              Connectivity Available?
            </label>
            <select
              id="triage-connectivity"
              className="form-control"
              disabled={!canEdit}
              value={form.connectivityAvailable}
              onChange={(e) => setForm({ ...form, connectivityAvailable: e.target.value })}
            >
              {TRIAGE_CONNECTIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-repro" className="form-field__label">
              Reproducible?
            </label>
            <select
              id="triage-repro"
              className="form-control"
              disabled={!canEdit}
              value={form.reproducible}
              onChange={(e) => setForm({ ...form, reproducible: e.target.value })}
            >
              {TRIAGE_REPRODUCIBILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="triage-error" className="form-field__label">
              Exact Error Message (if available)
            </label>
            <input
              id="triage-error"
              type="text"
              className="form-control"
              disabled={!canEdit}
              placeholder="e.g., AADSTS500121 or 403 Forbidden"
              value={form.errorMessage}
              onChange={(e) => setForm({ ...form, errorMessage: e.target.value })}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="triage-recent-changes" className="form-field__label">
            Relevant Recent Changes
          </label>
          <input
            id="triage-recent-changes"
            type="text"
            className="form-control"
            disabled={!canEdit}
            placeholder="e.g., OS update, password reset, phone replacement, new site..."
            value={form.recentChanges}
            onChange={(e) => setForm({ ...form, recentChanges: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label htmlFor="triage-notes" className="form-field__label">
            Diagnostic Notes
          </label>
          <textarea
            id="triage-notes"
            className="form-control"
            disabled={!canEdit}
            placeholder="Document isolation steps and verified observations..."
            value={form.diagnosticNotes}
            onChange={(e) => setForm({ ...form, diagnosticNotes: e.target.value })}
          />
        </div>

        {canEdit && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--color-slate-700)' }}>
              <input
                type="checkbox"
                checked={form.confirmSuggestedPriority}
                onChange={(e) =>
                  setForm({ ...form, confirmSuggestedPriority: e.target.checked })
                }
              />
              Confirm &amp; apply suggested priority ({suggestedPriority.toUpperCase()}) to incident
              SLA
            </label>

            <button type="submit" className="btn btn-primary btn-sm" disabled={isSaving}>
              <Save size={13} aria-hidden="true" />
              {isSaving ? 'Saving Triage...' : 'Save Triage'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
