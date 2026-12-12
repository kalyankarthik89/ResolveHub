import { useEffect, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import {
  ALLOWED_STATUS_TRANSITIONS,
  CATEGORY_OPTIONS,
  IMPACT_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  URGENCY_OPTIONS,
} from '../../constants/incidentOptions';
import { KB_PLATFORMS, calculateSuggestedPriority } from '../../constants/kbOptions';
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility';
import { fetchKbRecommendations } from '../../services/apiClient';
import { StatusBadge } from '../ui/StatusBadge';

export function IncidentFormModal({
  mode,
  incident,
  users,
  canAssign = true,
  isOpen,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) {
  const isEdit = mode === 'edit';
  const assignableUsers = users.filter((u) => u.role === 'admin' || u.role === 'agent');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'network',
    m365Platform: '',
    priority: 'medium',
    impact: 'individual',
    urgency: 'medium',
    status: 'open',
    assigneeId: '',
  });
  const [validationErrors, setValidationErrors] = useState({});
  const [suggestions, setSuggestions] = useState({
    loaded: false,
    loading: false,
    error: '',
    items: [],
  });

  useEffect(() => {
    if (!isOpen) return;

    if (isEdit && incident) {
      setFormData({
        title: incident.title || '',
        description: incident.description || '',
        category: incident.category || 'network',
        m365Platform: incident.m365Platform || '',
        priority: incident.priority || 'medium',
        impact: incident.impact || 'individual',
        urgency: incident.urgency || 'medium',
        status: incident.status || 'open',
        assigneeId: incident.assigneeId ? String(incident.assigneeId) : '',
      });
    } else {
      setFormData({
        title: '',
        description: '',
        category: 'network',
        m365Platform: '',
        priority: 'medium',
        impact: 'individual',
        urgency: 'medium',
        status: 'open',
        assigneeId: '',
      });
    }
    setValidationErrors({});
    setSuggestions({ loaded: false, loading: false, error: '', items: [] });
  }, [isOpen, isEdit, incident]);

  const dialogRef = useDialogAccessibility(isOpen, onClose);

  if (!isOpen) return null;

  const allowedStatuses =
    isEdit && incident
      ? ALLOWED_STATUS_TRANSITIONS[incident.status] || STATUS_OPTIONS.map((s) => s.value)
      : ['open'];

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const errors = {};

    const trimmedTitle = formData.title.trim();
    const trimmedDesc = formData.description.trim();

    if (trimmedTitle.length < 3 || trimmedTitle.length > 200) {
      errors.title = 'Subject must be between 3 and 200 characters.';
    }
    if (trimmedDesc.length < 10 || trimmedDesc.length > 5000) {
      errors.description = 'Description must be between 10 and 5000 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    const payload = {
      title: trimmedTitle,
      description: trimmedDesc,
      category: formData.category,
      m365Platform: formData.m365Platform || null,
      priority: formData.priority,
      impact: formData.impact,
      urgency: formData.urgency,
    };

    if (canAssign) {
      payload.assigneeId = formData.assigneeId ? Number(formData.assigneeId) : null;
    }

    if (isEdit) {
      payload.status = formData.status;
    }

    onSubmit(payload);
  }

  async function handleSuggestRunbooks() {
    setSuggestions({ loaded: false, loading: true, error: '', items: [] });
    try {
      const res = await fetchKbRecommendations({
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        platform: formData.m365Platform || undefined,
      });
      setSuggestions({
        loaded: true,
        loading: false,
        error: '',
        items: res.data || [],
      });
    } catch (err) {
      setSuggestions({
        loaded: true,
        loading: false,
        error: err.message || 'Unable to fetch runbook suggestions.',
        items: [],
      });
    }
  }

  const matrixSuggestedPriority = calculateSuggestedPriority(formData.impact, formData.urgency);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="incident-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="incident-modal-title" className="modal-title">
            {isEdit ? `Edit Incident ${incident?.ticketNumber}` : 'Create New Incident'}
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} noValidate>
          <div className="modal-body">
            {serverError && (
              <div className="error-callout" role="alert">
                {serverError}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="incident-title" className="form-field__label">
                Subject *
              </label>
              <input
                id="incident-title"
                type="text"
                className="form-control"
                value={formData.title}
                onChange={(event) => handleChange('title', event.target.value)}
                placeholder="e.g., Core VPN split-tunnel DNS failure"
                required
              />
              {validationErrors.title && (
                <span className="form-field__error" role="alert">
                  {validationErrors.title}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="incident-description" className="form-field__label">
                Description *
              </label>
              <textarea
                id="incident-description"
                className="form-control"
                value={formData.description}
                onChange={(event) => handleChange('description', event.target.value)}
                placeholder="Describe symptoms, affected systems, and troubleshooting steps..."
                required
              />
              {validationErrors.description && (
                <span className="form-field__error" role="alert">
                  {validationErrors.description}
                </span>
              )}
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="incident-category" className="form-field__label">
                  Category
                </label>
                <select
                  id="incident-category"
                  className="form-control"
                  value={formData.category}
                  onChange={(event) => handleChange('category', event.target.value)}
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="incident-m365-platform" className="form-field__label">
                  Microsoft 365 Platform (Optional)
                </label>
                <select
                  id="incident-m365-platform"
                  className="form-control"
                  value={formData.m365Platform}
                  onChange={(event) => handleChange('m365Platform', event.target.value)}
                >
                  <option value="">None / General IT</option>
                  {KB_PLATFORMS.map((platform) => (
                    <option key={platform} value={platform}>
                      {platform}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="incident-priority" className="form-field__label">
                  Priority (Matrix suggests: {matrixSuggestedPriority.toUpperCase()})
                </label>
                <select
                  id="incident-priority"
                  className="form-control"
                  value={formData.priority}
                  onChange={(event) => handleChange('priority', event.target.value)}
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="incident-impact" className="form-field__label">
                  Impact
                </label>
                <select
                  id="incident-impact"
                  className="form-control"
                  value={formData.impact}
                  onChange={(event) => handleChange('impact', event.target.value)}
                >
                  {IMPACT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="incident-urgency" className="form-field__label">
                  Urgency
                </label>
                <select
                  id="incident-urgency"
                  className="form-control"
                  value={formData.urgency}
                  onChange={(event) => handleChange('urgency', event.target.value)}
                >
                  {URGENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {isEdit && (
                <div className="form-field">
                  <label htmlFor="incident-status" className="form-field__label">
                    Workflow Status
                  </label>
                  <select
                    id="incident-status"
                    className="form-control"
                    value={formData.status}
                    onChange={(event) => handleChange('status', event.target.value)}
                  >
                    {STATUS_OPTIONS.filter((opt) => allowedStatuses.includes(opt.value)).map(
                      (opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              {canAssign && (
                <div className="form-field">
                  <label htmlFor="incident-assignee" className="form-field__label">
                    Assign Support Engineer
                  </label>
                  <select
                    id="incident-assignee"
                    className="form-control"
                    value={formData.assigneeId}
                    onChange={(event) => handleChange('assigneeId', event.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {assignableUsers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.fullName} ({user.department})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="m365-section-card m365-section-card--subtle">
              <div className="m365-section-header">
                <span className="m365-section-title">
                  <BookOpen size={14} aria-hidden="true" />
                  Relevant M365 Runbook Suggestions
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSuggestRunbooks}
                  disabled={suggestions.loading}
                >
                  {suggestions.loading ? 'Checking...' : 'Check Suggested Runbooks'}
                </button>
              </div>

              {suggestions.error && (
                <div className="error-callout" role="alert">
                  {suggestions.error}
                </div>
              )}

              {suggestions.loaded && suggestions.items.length === 0 && !suggestions.error && (
                <p style={{ fontSize: '12.5px', color: 'var(--color-slate-600)' }}>
                  No Microsoft 365 runbooks matched these keywords or platform.
                </p>
              )}

              {suggestions.items.length > 0 && (
                <div className="page-stack" style={{ gap: '8px' }}>
                  {suggestions.items.map((item) => (
                    <div key={item.articleCode} className="m365-section-card">
                      <div className="m365-section-header">
                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                          {item.articleCode} — {item.title}
                        </span>
                        <StatusBadge variant="info">{item.platform}</StatusBadge>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--color-slate-600)' }}>
                        {item.matchReasons.join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving...'
                : isEdit
                ? 'Save Changes'
                : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
