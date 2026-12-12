import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Link2,
  Play,
  Save,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSupportLevelMeta } from '../../constants/kbOptions';
import {
  fetchIncidentDiagnostics,
  fetchIncidentKbLinks,
  fetchKbArticles,
  fetchKbRecommendations,
  linkKbArticleToIncident,
  startIncidentDiagnostic,
  unlinkKbArticleFromIncident,
  updateDiagnosticSession,
  updateDiagnosticStep,
} from '../../services/apiClient';
import { StatusBadge } from '../ui/StatusBadge';

export function IncidentRunbooksPanel({
  incident,
  canEdit,
  isStaff,
  onIncidentChanged,
  onToast,
}) {
  const [recommendations, setRecommendations] = useState([]);
  const [linkedArticles, setLinkedArticles] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [catalogArticles, setCatalogArticles] = useState([]);
  const [manualArticleCode, setManualArticleCode] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState('');

  // Local editable drafts per diagnostic step and session outcome
  const [stepDrafts, setStepDrafts] = useState({});
  const [outcomeDrafts, setOutcomeDrafts] = useState({});

  const loadWorkspace = useCallback(
    async (signal) => {
      if (!incident?.id) return;
      setIsLoading(true);
      setError('');
      try {
        const requests = [
          fetchIncidentKbLinks(incident.id, signal),
          fetchKbRecommendations({ incidentId: incident.id }, signal),
        ];
        if (isStaff) {
          requests.push(fetchIncidentDiagnostics(incident.id, signal));
          requests.push(fetchKbArticles({ limit: 50 }, signal));
        }

        const [linksRes, recsRes, diagRes, kbRes] = await Promise.all(requests);
        setLinkedArticles(linksRes?.data || []);
        setRecommendations(recsRes?.data || []);

        if (isStaff) {
          const loadedSessions = diagRes?.data || [];
          setSessions(loadedSessions);
          setCatalogArticles(kbRes?.data || []);

          const nextStepDrafts = {};
          const nextOutcomeDrafts = {};
          for (const s of loadedSessions) {
            nextOutcomeDrafts[s.id] = {
              status: s.status || 'in_progress',
              outcomeSummary: s.outcomeSummary || '',
            };
            for (const step of s.steps || []) {
              nextStepDrafts[step.id] = {
                findingNote: step.findingNote || '',
                naReason: step.naReason || '',
              };
            }
          }
          setStepDrafts(nextStepDrafts);
          setOutcomeDrafts(nextOutcomeDrafts);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load runbooks and diagnostics.');
      } finally {
        setIsLoading(false);
      }
    },
    [incident?.id, isStaff]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadWorkspace(controller.signal);
    return () => controller.abort();
  }, [loadWorkspace]);

  const linkedIds = new Set(linkedArticles.map((l) => l.kbArticleId));
  const startedCodes = new Set(sessions.map((s) => s.articleCode));

  async function handleLinkArticle(articleCode, linkSource = 'manual', matchReason = '') {
    setBusyKey(`link-${articleCode}`);
    try {
      const res = await linkKbArticleToIncident(incident.id, {
        articleCode,
        linkSource,
        matchReason: matchReason || undefined,
      });
      setLinkedArticles(res.data || []);
      onToast?.('success', `Linked runbook ${articleCode} to ${incident.ticketNumber}.`);
      await onIncidentChanged?.(incident.id);
    } catch (err) {
      onToast?.('error', err.message || 'Unable to link runbook.');
    } finally {
      setBusyKey('');
    }
  }

  async function handleUnlinkArticle(articleCode) {
    setBusyKey(`unlink-${articleCode}`);
    try {
      const res = await unlinkKbArticleFromIncident(incident.id, articleCode);
      setLinkedArticles(res.data || []);
      onToast?.('success', `Removed runbook ${articleCode} association.`);
      await onIncidentChanged?.(incident.id);
    } catch (err) {
      onToast?.('error', err.message || 'Unable to remove runbook link.');
    } finally {
      setBusyKey('');
    }
  }

  async function handleStartChecklist(articleCode) {
    setBusyKey(`start-${articleCode}`);
    try {
      await startIncidentDiagnostic(incident.id, { articleCode });
      onToast?.('success', `Started persistent diagnostic checklist for ${articleCode}.`);
      await loadWorkspace();
      await onIncidentChanged?.(incident.id);
    } catch (err) {
      onToast?.('error', err.message || 'Unable to start diagnostic checklist.');
    } finally {
      setBusyKey('');
    }
  }

  async function handleSaveStep(sessionId, stepId, nextStatus) {
    const draft = stepDrafts[stepId] || { findingNote: '', naReason: '' };
    if (nextStatus === 'not_applicable' && draft.naReason.trim().length < 3) {
      onToast?.('error', 'Please enter a brief reason (3+ chars) before marking a step N/A.');
      return;
    }

    setBusyKey(`step-${stepId}`);
    try {
      const res = await updateDiagnosticStep(incident.id, sessionId, stepId, {
        status: nextStatus,
        findingNote: draft.findingNote,
        naReason: nextStatus === 'not_applicable' ? draft.naReason : undefined,
      });
      setSessions((prev) => prev.map((s) => (s.id === sessionId ? res.data : s)));
      onToast?.('success', 'Diagnostic step saved.');
      await onIncidentChanged?.(incident.id);
    } catch (err) {
      onToast?.('error', err.message || 'Failed to update diagnostic step.');
    } finally {
      setBusyKey('');
    }
  }

  async function handleSaveSessionOutcome(sessionId) {
    const draft = outcomeDrafts[sessionId] || { status: 'in_progress', outcomeSummary: '' };
    setBusyKey(`session-${sessionId}`);
    try {
      const res = await updateDiagnosticSession(incident.id, sessionId, {
        status: draft.status,
        outcomeSummary: draft.outcomeSummary,
      });
      setSessions((prev) => prev.map((s) => (s.id === sessionId ? res.data : s)));
      onToast?.('success', 'Diagnostic session outcome saved.');
      await onIncidentChanged?.(incident.id);
    } catch (err) {
      onToast?.('error', err.message || 'Failed to save diagnostic outcome.');
    } finally {
      setBusyKey('');
    }
  }

  if (isLoading) {
    return (
      <div className="page-stack" aria-busy="true" aria-label="Loading runbooks and diagnostics">
        <div className="skeleton-row" />
        <div className="skeleton-row" />
        <div className="skeleton-row" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-callout" role="alert">
        {error}
      </div>
    );
  }

  return (
    <div className="page-stack">
      {/* Linked Runbooks */}
      <section className="m365-section-card" aria-labelledby="linked-runbooks-heading">
        <div className="m365-section-header">
          <h3 id="linked-runbooks-heading" className="m365-section-title">
            <Link2 size={15} aria-hidden="true" />
            Linked Knowledge Base Runbooks ({linkedArticles.length})
          </h3>
        </div>

        {linkedArticles.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-slate-500)' }}>
            No runbooks are linked to this incident yet.
          </p>
        ) : (
          <div className="page-stack" style={{ gap: '10px' }}>
            {linkedArticles.map((link) => {
              const supportMeta = getSupportLevelMeta(link.supportLevel);
              const alreadyHasSession = startedCodes.has(link.articleCode);
              return (
                <div key={link.id} className="m365-section-card m365-section-card--subtle">
                  <div className="m365-section-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="kb-card__code">{link.articleCode}</span>
                      <StatusBadge variant="neutral">{link.platform}</StatusBadge>
                      <StatusBadge variant={supportMeta.variant}>{supportMeta.label}</StatusBadge>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <Link
                        to={`/knowledge-base/${link.articleCode}`}
                        className="btn btn-secondary btn-sm"
                      >
                        <ExternalLink size={12} aria-hidden="true" />
                        Open KB
                      </Link>
                      {canEdit && isStaff && !alreadyHasSession && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyKey === `start-${link.articleCode}`}
                          onClick={() => handleStartChecklist(link.articleCode)}
                        >
                          <Play size={12} aria-hidden="true" />
                          Start Checklist
                        </button>
                      )}
                      {canEdit && isStaff && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyKey === `unlink-${link.articleCode}`}
                          onClick={() => handleUnlinkArticle(link.articleCode)}
                          aria-label={`Remove ${link.articleCode}`}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--color-slate-900)' }}>
                    {link.title}
                  </div>
                  {link.matchReason && (
                    <div style={{ fontSize: '12px', color: 'var(--color-slate-600)' }}>
                      Link context: {link.matchReason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {canEdit && isStaff && catalogArticles.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'end', flexWrap: 'wrap' }}>
            <div className="form-field" style={{ flex: '1 1 240px' }}>
              <label htmlFor="manual-kb-select" className="form-field__label">
                Link Another KB Runbook Manually
              </label>
              <select
                id="manual-kb-select"
                className="form-control"
                value={manualArticleCode}
                onChange={(e) => setManualArticleCode(e.target.value)}
              >
                <option value="">Select a runbook...</option>
                {catalogArticles
                  .filter((a) => !linkedIds.has(a.articleCode))
                  .map((a) => (
                    <option key={a.articleCode} value={a.articleCode}>
                      {a.articleCode} — {a.title} ({a.platform})
                    </option>
                  ))}
              </select>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!manualArticleCode || busyKey === `link-${manualArticleCode}`}
              onClick={() => {
                handleLinkArticle(manualArticleCode, 'manual', 'Manually linked during investigation');
                setManualArticleCode('');
              }}
            >
              <Link2 size={14} aria-hidden="true" />
              Link Runbook
            </button>
          </div>
        )}
      </section>

      {/* Recommended Runbooks */}
      <section className="m365-section-card" aria-labelledby="recommended-runbooks-heading">
        <div className="m365-section-header">
          <h3 id="recommended-runbooks-heading" className="m365-section-title">
            <BookOpen size={15} aria-hidden="true" />
            Recommended Runbooks (Deterministic Keyword &amp; Platform Match)
          </h3>
        </div>

        {recommendations.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-slate-500)' }}>
            No matching Microsoft 365 runbooks matched this incident&apos;s platform, subject, or
            description keywords.
          </p>
        ) : (
          <div className="page-stack" style={{ gap: '10px' }}>
            {recommendations.map((rec) => {
              const isLinked = linkedIds.has(rec.articleCode);
              return (
                <div key={rec.articleCode} className="m365-section-card m365-section-card--subtle">
                  <div className="m365-section-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="kb-card__code">{rec.articleCode}</span>
                      <StatusBadge variant="neutral">{rec.platform}</StatusBadge>
                      <StatusBadge variant="info">Match score: {rec.score}</StatusBadge>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Link
                        to={`/knowledge-base/${rec.articleCode}`}
                        className="btn btn-secondary btn-sm"
                      >
                        View
                      </Link>
                      {canEdit && isStaff && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isLinked || busyKey === `link-${rec.articleCode}`}
                          onClick={() =>
                            handleLinkArticle(
                              rec.articleCode,
                              'recommended',
                              rec.matchReasons.join(' | ')
                            )
                          }
                        >
                          {isLinked ? 'Linked' : 'Link Runbook'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--color-slate-900)' }}>
                    {rec.title}
                  </div>
                  <div className="m365-reason-list" aria-label="Recommendation reasons">
                    {rec.matchReasons.map((reason, idx) => (
                      <span key={idx} className="m365-reason-chip">
                        {reason}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Persistent Diagnostic Checklists (Staff Only) */}
      {isStaff && (
        <section className="m365-section-card" aria-labelledby="diag-sessions-heading">
          <div className="m365-section-header">
            <h3 id="diag-sessions-heading" className="m365-section-title">
              <ClipboardList size={15} aria-hidden="true" />
              Persistent Diagnostic Checklists ({sessions.length})
            </h3>
          </div>
          <p className="panel-subtitle">
            Diagnostic progress is saved per incident and persists across refreshes. Completing
            steps never automatically resolves the ticket or exposes secrets.
          </p>

          {sessions.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--color-slate-500)' }}>
              No diagnostic session started yet. Link a runbook above and click &ldquo;Start
              Checklist&rdquo; to begin structured troubleshooting.
            </p>
          ) : (
            <div className="page-stack">
              {sessions.map((session) => {
                const outcomeDraft = outcomeDrafts[session.id] || {
                  status: session.status,
                  outcomeSummary: session.outcomeSummary || '',
                };
                return (
                  <div key={session.id} className="m365-section-card m365-section-card--subtle">
                    <div className="m365-section-header">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span className="kb-card__code">{session.articleCode}</span>
                          <StatusBadge
                            variant={
                              session.status === 'completed'
                                ? 'success'
                                : session.status === 'escalated'
                                ? 'warning'
                                : 'info'
                            }
                          >
                            {session.status.replace('_', ' ')}
                          </StatusBadge>
                          <span style={{ fontSize: '12px', color: 'var(--color-slate-600)' }}>
                            {session.counts.completed} completed · {session.counts.notApplicable}{' '}
                            N/A · {session.counts.pending} pending
                          </span>
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '13.5px', marginTop: '4px' }}>
                          {session.articleTitleSnapshot}
                        </div>
                      </div>
                    </div>

                    <div className="page-stack" style={{ gap: '8px' }}>
                      {(session.steps || []).map((step) => {
                        const draft = stepDrafts[step.id] || {
                          findingNote: '',
                          naReason: '',
                        };
                        return (
                          <div
                            key={step.id}
                            className={`diag-step-card ${
                              step.status === 'completed'
                                ? 'diag-step-card--completed'
                                : step.status === 'not_applicable'
                                ? 'diag-step-card--na'
                                : ''
                            }`}
                          >
                            <div className="diag-step-card__top">
                              <div style={{ flex: '1 1 280px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-slate-500)', textTransform: 'uppercase' }}>
                                  Step {step.stepOrder} ·{' '}
                                  {step.stepType === 'diagnostic_question'
                                    ? 'Diagnostic Check'
                                    : 'Procedure'}
                                </div>
                                <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-slate-900)' }}>
                                  {step.stepTitleSnapshot}
                                </div>
                              </div>
                              <StatusBadge
                                variant={
                                  step.status === 'completed'
                                    ? 'success'
                                    : step.status === 'not_applicable'
                                    ? 'neutral'
                                    : 'info'
                                }
                              >
                                {step.status === 'not_applicable' ? 'N/A' : step.status}
                              </StatusBadge>
                            </div>

                            {canEdit ? (
                              <>
                                <div className="form-grid-2">
                                  <div className="form-field">
                                    <label
                                      htmlFor={`finding-${step.id}`}
                                      className="form-field__label"
                                    >
                                      Finding / Observation
                                    </label>
                                    <input
                                      id={`finding-${step.id}`}
                                      type="text"
                                      className="form-control"
                                      placeholder="Record observed result (never enter passwords/tokens)..."
                                      value={draft.findingNote}
                                      onChange={(e) =>
                                        setStepDrafts((prev) => ({
                                          ...prev,
                                          [step.id]: { ...draft, findingNote: e.target.value },
                                        }))
                                      }
                                    />
                                  </div>
                                  <div className="form-field">
                                    <label
                                      htmlFor={`na-reason-${step.id}`}
                                      className="form-field__label"
                                    >
                                      N/A Reason (required if N/A)
                                    </label>
                                    <input
                                      id={`na-reason-${step.id}`}
                                      type="text"
                                      className="form-control"
                                      placeholder="e.g., Windows-only step on macOS host"
                                      value={draft.naReason}
                                      onChange={(e) =>
                                        setStepDrafts((prev) => ({
                                          ...prev,
                                          [step.id]: { ...draft, naReason: e.target.value },
                                        }))
                                      }
                                    />
                                  </div>
                                </div>

                                <div className="diag-step-actions">
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={busyKey === `step-${step.id}`}
                                    onClick={() => handleSaveStep(session.id, step.id, 'completed')}
                                  >
                                    <CheckCircle2 size={12} aria-hidden="true" />
                                    Mark Completed
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    disabled={busyKey === `step-${step.id}`}
                                    onClick={() =>
                                      handleSaveStep(session.id, step.id, 'not_applicable')
                                    }
                                  >
                                    <Ban size={12} aria-hidden="true" />
                                    Mark N/A
                                  </button>
                                  {step.status !== 'pending' && (
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      disabled={busyKey === `step-${step.id}`}
                                      onClick={() =>
                                        handleSaveStep(session.id, step.id, 'pending')
                                      }
                                    >
                                      Reset Pending
                                    </button>
                                  )}
                                </div>
                              </>
                            ) : (
                              <>
                                {step.findingNote && (
                                  <div style={{ fontSize: '12.5px', color: 'var(--color-slate-700)' }}>
                                    <strong>Finding:</strong> {step.findingNote}
                                  </div>
                                )}
                                {step.naReason && (
                                  <div style={{ fontSize: '12.5px', color: 'var(--color-slate-600)' }}>
                                    <strong>N/A Reason:</strong> {step.naReason}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {canEdit && (
                      <div className="m365-section-card" style={{ marginTop: '6px' }}>
                        <div className="form-grid-2">
                          <div className="form-field">
                            <label
                              htmlFor={`session-status-${session.id}`}
                              className="form-field__label"
                            >
                              Session Status
                            </label>
                            <select
                              id={`session-status-${session.id}`}
                              className="form-control"
                              value={outcomeDraft.status}
                              onChange={(e) =>
                                setOutcomeDrafts((prev) => ({
                                  ...prev,
                                  [session.id]: { ...outcomeDraft, status: e.target.value },
                                }))
                              }
                            >
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Diagnostics Completed</option>
                              <option value="escalated">Escalated to Specialist</option>
                            </select>
                          </div>
                          <div className="form-field">
                            <label
                              htmlFor={`session-outcome-${session.id}`}
                              className="form-field__label"
                            >
                              Troubleshooting Outcome Summary
                            </label>
                            <input
                              id={`session-outcome-${session.id}`}
                              type="text"
                              className="form-control"
                              placeholder="Summarize diagnostic outcome..."
                              value={outcomeDraft.outcomeSummary}
                              onChange={(e) =>
                                setOutcomeDrafts((prev) => ({
                                  ...prev,
                                  [session.id]: {
                                    ...outcomeDraft,
                                    outcomeSummary: e.target.value,
                                  },
                                }))
                              }
                            />
                          </div>
                        </div>
                        <div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={busyKey === `session-${session.id}`}
                            onClick={() => handleSaveSessionOutcome(session.id)}
                          >
                            <Save size={13} aria-hidden="true" />
                            Save Diagnostic Outcome
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
