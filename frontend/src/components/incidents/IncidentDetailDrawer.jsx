import { useEffect, useState } from 'react';
import { Edit3, Send, Trash2, X } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  formatDateTime,
  getOptionMeta,
  getSlaStatusInfo,
} from '../../constants/incidentOptions';
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility';
import { StatusBadge } from '../ui/StatusBadge';
import { IncidentEscalationPanel } from './IncidentEscalationPanel';
import './IncidentM365Workspace.css';
import { IncidentResolutionPanel } from './IncidentResolutionPanel';
import { IncidentRunbooksPanel } from './IncidentRunbooksPanel';
import { IncidentTriagePanel } from './IncidentTriagePanel';

export function IncidentDetailDrawer({
  incident,
  canEdit = false,
  canTroubleshoot = false,
  canArchive = false,
  canPostInternal = false,
  isOpen,
  isLoading,
  isSubmittingComment,
  onClose,
  onEdit,
  onArchive,
  onAddComment,
  onIncidentChanged,
  onToast,
}) {
  const [activeTab, setActiveTab] = useState('comments');
  const [commentBody, setCommentBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [commentError, setCommentError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('comments');
    setCommentBody('');
    setIsInternal(false);
    setCommentError('');
  }, [isOpen, incident?.id]);

  const drawerRef = useDialogAccessibility(isOpen, onClose);
  const isStaff = canPostInternal;

  if (!isOpen) return null;

  async function handleCommentSubmit(event) {
    event.preventDefault();
    const trimmed = commentBody.trim();
    if (!trimmed) {
      setCommentError('Comment cannot be empty.');
      return;
    }
    setCommentError('');
    const ok = await onAddComment(incident.id, {
      body: trimmed,
      isInternal: canPostInternal ? isInternal : false,
    });
    if (ok) {
      setCommentBody('');
      setIsInternal(false);
    }
  }

  const priorityMeta = incident ? getOptionMeta(PRIORITY_OPTIONS, incident.priority) : null;
  const statusMeta = incident ? getOptionMeta(STATUS_OPTIONS, incident.status) : null;
  const categoryMeta = incident ? getOptionMeta(CATEGORY_OPTIONS, incident.category) : null;
  const slaMeta = incident ? getSlaStatusInfo(incident) : null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        ref={drawerRef}
        tabIndex={-1}
        className="drawer-panel drawer-panel--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-incident-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            {incident && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--color-navy-700)' }}>
                  {incident.ticketNumber}
                </span>
                <span
                  className={`origin-tag ${
                    incident.isSimulated
                      ? 'origin-tag--simulated'
                      : incident.isDemo
                      ? 'origin-tag--demo'
                      : 'origin-tag--live'
                  }`}
                >
                  {incident.isSimulated
                    ? 'Simulated Scenario'
                    : incident.isDemo
                    ? 'Demo Seed'
                    : 'Local Record'}
                </span>
                {incident.m365Platform && (
                  <StatusBadge variant="info">{incident.m365Platform}</StatusBadge>
                )}
              </div>
            )}
            <h2 id="drawer-incident-title" className="modal-title">
              {isLoading ? 'Loading incident...' : incident?.title}
            </h2>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Close incident details"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer-body">
          {isLoading || !incident ? (
            <div className="page-stack">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <StatusBadge variant={priorityMeta.variant}>{priorityMeta.label}</StatusBadge>
                  <StatusBadge variant={statusMeta.variant} showDot>
                    {statusMeta.label}
                  </StatusBadge>
                  <StatusBadge variant="neutral">{categoryMeta.label}</StatusBadge>
                  {slaMeta && <StatusBadge variant={slaMeta.variant}>{slaMeta.label}</StatusBadge>}
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  {canEdit && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onEdit(incident)}
                    >
                      <Edit3 size={13} aria-hidden="true" />
                      Edit
                    </button>
                  )}
                  {canArchive && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onArchive(incident)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      Archive
                    </button>
                  )}
                </div>
              </div>

              <div>
                <h3 className="detail-section-title">Description</h3>
                <p style={{ fontSize: '13.5px', color: 'var(--color-slate-700)', whiteSpace: 'pre-wrap' }}>
                  {incident.description}
                </p>
              </div>

              <div className="detail-meta-grid">
                <div>
                  <div className="detail-meta-item__label">Requester</div>
                  <div className="detail-meta-item__value">
                    {incident.requester?.fullName} ({incident.requester?.department || 'General'})
                  </div>
                </div>
                <div>
                  <div className="detail-meta-item__label">Assigned Engineer</div>
                  <div className="detail-meta-item__value">
                    {incident.assignee?.fullName || 'Unassigned'}
                  </div>
                </div>
                <div>
                  <div className="detail-meta-item__label">SLA Target</div>
                  <div className="detail-meta-item__value">{formatDateTime(incident.slaDueAt)}</div>
                </div>
                <div>
                  <div className="detail-meta-item__label">Created</div>
                  <div className="detail-meta-item__value">{formatDateTime(incident.createdAt)}</div>
                </div>
                {incident.resolvedAt && (
                  <div>
                    <div className="detail-meta-item__label">Resolved At</div>
                    <div className="detail-meta-item__value">
                      {formatDateTime(incident.resolvedAt)}
                    </div>
                  </div>
                )}
                {incident.closedAt && (
                  <div>
                    <div className="detail-meta-item__label">Closed At</div>
                    <div className="detail-meta-item__value">
                      {formatDateTime(incident.closedAt)}
                    </div>
                  </div>
                )}
              </div>

              <div className="tabs-bar tabs-bar--wrap" role="tablist" aria-label="Incident activity tabs">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'comments'}
                  className={`tab-btn ${activeTab === 'comments' ? 'tab-btn--active' : ''}`}
                  onClick={() => setActiveTab('comments')}
                >
                  Comments ({incident.comments?.length || 0})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'runbooks'}
                  className={`tab-btn ${activeTab === 'runbooks' ? 'tab-btn--active' : ''}`}
                  onClick={() => setActiveTab('runbooks')}
                >
                  {isStaff ? 'Runbooks & Checklist' : 'Linked Runbooks'}
                </button>
                {isStaff && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'triage'}
                    className={`tab-btn ${activeTab === 'triage' ? 'tab-btn--active' : ''}`}
                    onClick={() => setActiveTab('triage')}
                  >
                    Triage
                  </button>
                )}
                {isStaff && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'escalation'}
                    className={`tab-btn ${activeTab === 'escalation' ? 'tab-btn--active' : ''}`}
                    onClick={() => setActiveTab('escalation')}
                  >
                    Escalation
                  </button>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'resolution'}
                  className={`tab-btn ${activeTab === 'resolution' ? 'tab-btn--active' : ''}`}
                  onClick={() => setActiveTab('resolution')}
                >
                  Resolution
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'audit'}
                  className={`tab-btn ${activeTab === 'audit' ? 'tab-btn--active' : ''}`}
                  onClick={() => setActiveTab('audit')}
                >
                  Activity History ({incident.auditLogs?.length || 0})
                </button>
              </div>

              {activeTab === 'comments' && (
                <div className="page-stack">
                  <div className="comment-list">
                    {incident.comments?.length === 0 ? (
                      <p style={{ fontSize: '13px', color: 'var(--color-slate-500)' }}>
                        No comments yet. Add an update below.
                      </p>
                    ) : (
                      incident.comments?.map((comment) => (
                        <article
                          key={comment.id}
                          className={`comment-card ${
                            comment.isInternal ? 'comment-card--internal' : ''
                          }`}
                        >
                          <div className="comment-card__header">
                            <span>
                              <span className="comment-card__author">{comment.authorName}</span>{' '}
                              {comment.isInternal && (
                                <StatusBadge variant="warning">Internal Note</StatusBadge>
                              )}
                            </span>
                            <span>{formatDateTime(comment.createdAt)}</span>
                          </div>
                          <p style={{ fontSize: '13px', color: 'var(--color-slate-800)' }}>
                            {comment.body}
                          </p>
                        </article>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleCommentSubmit} className="page-stack">
                    <div className="form-field">
                      <label htmlFor="comment-body" className="form-field__label">
                        Add Comment
                      </label>
                      <textarea
                        id="comment-body"
                        className="form-control"
                        value={commentBody}
                        onChange={(event) => {
                          setCommentBody(event.target.value);
                          if (commentError) setCommentError('');
                        }}
                        placeholder={
                          canPostInternal
                            ? 'Write a public status update or internal troubleshooting note...'
                            : 'Add additional information for the service desk...'
                        }
                      />
                      {commentError && (
                        <span className="form-field__error" role="alert">
                          {commentError}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                      {canPostInternal ? (
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: 'var(--color-slate-700)' }}>
                          <input
                            type="checkbox"
                            checked={isInternal}
                            onChange={(event) => setIsInternal(event.target.checked)}
                          />
                          Internal agent work note
                        </label>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--color-slate-500)' }}>
                          Visible to you and assigned support staff
                        </span>
                      )}

                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={isSubmittingComment}
                      >
                        <Send size={13} aria-hidden="true" />
                        {isSubmittingComment ? 'Posting...' : 'Post Comment'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'runbooks' && (
                <IncidentRunbooksPanel
                  incident={incident}
                  canEdit={canTroubleshoot}
                  isStaff={isStaff}
                  onIncidentChanged={onIncidentChanged}
                  onToast={onToast}
                />
              )}

              {activeTab === 'triage' && isStaff && (
                <IncidentTriagePanel
                  incident={incident}
                  canEdit={canTroubleshoot}
                  onIncidentChanged={onIncidentChanged}
                  onToast={onToast}
                />
              )}

              {activeTab === 'escalation' && isStaff && (
                <IncidentEscalationPanel
                  incident={incident}
                  canEdit={canTroubleshoot}
                  onIncidentChanged={onIncidentChanged}
                  onToast={onToast}
                />
              )}

              {activeTab === 'resolution' && (
                <IncidentResolutionPanel
                  incident={incident}
                  canEdit={canTroubleshoot}
                  isStaff={isStaff}
                  onIncidentChanged={onIncidentChanged}
                  onToast={onToast}
                />
              )}

              {activeTab === 'audit' && (
                <div className="audit-list">
                  {incident.auditLogs?.length === 0 ? (
                    <p style={{ fontSize: '13px', color: 'var(--color-slate-500)' }}>
                      No activity recorded.
                    </p>
                  ) : (
                    incident.auditLogs?.map((log) => (
                      <div key={log.id} className="audit-item">
                        <div>
                          {log.actorName && (
                            <>
                              <strong>{log.actorName}</strong> ·{' '}
                            </>
                          )}
                          <span>{log.action.replace('_', ' ')}</span>
                          {log.fieldName && (
                            <span>
                              {' '}
                              (<code>{log.fieldName}</code>:{' '}
                              {log.oldValue ? `${log.oldValue} -> ` : ''}
                              <strong>{log.newValue}</strong>)
                            </span>
                          )}
                        </div>
                        <div className="audit-item__meta">{formatDateTime(log.createdAt)}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
