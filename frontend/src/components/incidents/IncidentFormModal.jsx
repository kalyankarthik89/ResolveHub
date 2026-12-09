import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ALLOWED_STATUS_TRANSITIONS,
  CATEGORY_OPTIONS,
  IMPACT_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  URGENCY_OPTIONS,
} from '../../constants/incidentOptions';
import { useDialogAccessibility } from '../../hooks/useDialogAccessibility';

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
    priority: 'medium',
    impact: 'individual',
    urgency: 'medium',
    status: 'open',
    assigneeId: '',
  });
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    if (isEdit && incident) {
      setFormData({
        title: incident.title || '',
        description: incident.description || '',
        category: incident.category || 'network',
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
        priority: 'medium',
        impact: 'individual',
        urgency: 'medium',
        status: 'open',
        assigneeId: '',
      });
    }
    setValidationErrors({});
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
                <label htmlFor="incident-priority" className="form-field__label">
                  Priority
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
