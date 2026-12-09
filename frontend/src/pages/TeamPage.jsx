import { useCallback, useEffect, useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';
import '../components/incidents/Incidents.css';
import { useAuth } from '../context/AuthContext';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';
import { createUserAccount, fetchUsers, updateUserAccount } from '../services/apiClient';
import './Pages.css';

const ROLE_BADGE_MAP = {
  admin: { label: 'Administrator', variant: 'info' },
  agent: { label: 'Support Agent', variant: 'warning' },
  requester: { label: 'Requester', variant: 'neutral' },
};

export function TeamPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [pendingUserId, setPendingUserId] = useState(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formState, setFormState] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'agent',
    department: '',
    jobTitle: '',
  });
  const [formError, setFormError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const loadUsers = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetchUsers({}, signal);
      setUsers(res.data || []);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Unable to load team directory.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadUsers(controller.signal);
    return () => controller.abort();
  }, [loadUsers]);

  const closeCreateModal = useCallback(() => setIsCreateOpen(false), []);
  const createDialogRef = useDialogAccessibility(Boolean(isCreateOpen && isAdmin), closeCreateModal);

  async function handleRoleChange(targetUser, nextRole) {
    if (nextRole === targetUser.role) return;
    setPendingUserId(targetUser.id);
    setNotice(null);
    try {
      await updateUserAccount(targetUser.id, { role: nextRole });
      setNotice({
        type: 'success',
        message: `Updated ${targetUser.fullName}'s role to ${nextRole} and invalidated active sessions.`,
      });
      await loadUsers();
    } catch (err) {
      setNotice({ type: 'error', message: err.message || 'Failed to update role.' });
    } finally {
      setPendingUserId(null);
    }
  }

  async function handleToggleActive(targetUser) {
    setPendingUserId(targetUser.id);
    setNotice(null);
    try {
      const nextActive = !targetUser.isActive;
      await updateUserAccount(targetUser.id, { isActive: nextActive });
      setNotice({
        type: 'success',
        message: `${targetUser.fullName} has been ${nextActive ? 'activated' : 'deactivated'}.`,
      });
      await loadUsers();
    } catch (err) {
      setNotice({ type: 'error', message: err.message || 'Failed to update account status.' });
    } finally {
      setPendingUserId(null);
    }
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();
    setFormError('');

    if (formState.fullName.trim().length < 2) {
      setFormError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (formState.password.length < 10) {
      setFormError(
        'Initial password must be at least 10 characters with uppercase, lowercase, and a number or symbol.'
      );
      return;
    }

    setIsCreating(true);
    try {
      const res = await createUserAccount({
        fullName: formState.fullName.trim(),
        email: formState.email.trim(),
        password: formState.password,
        role: formState.role,
        department: formState.department.trim() || null,
        jobTitle: formState.jobTitle.trim() || null,
      });
      setNotice({
        type: 'success',
        message: `Created user account for ${res.data.fullName} (${res.data.role}).`,
      });
      setIsCreateOpen(false);
      setFormState({
        fullName: '',
        email: '',
        password: '',
        role: 'agent',
        department: '',
        jobTitle: '',
      });
      await loadUsers();
    } catch (err) {
      setFormError(err.message || 'Failed to create user account.');
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="incidents-toolbar">
        <div className="prototype-note">
          {isAdmin
            ? 'Administrator View: Manage user accounts, role assignments, and account status. Role or status changes immediately revoke affected user sessions.'
            : 'Support Agent View: Minimal assignable support directory.'}
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setFormError('');
              setIsCreateOpen(true);
            }}
          >
            <UserPlus size={16} aria-hidden="true" />
            Create User
          </button>
        )}
      </div>

      {notice && (
        <div
          className={`toast-banner ${
            notice.type === 'error' ? 'toast-banner--error' : 'toast-banner--success'
          }`}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          <span>{notice.message}</span>
          <button
            type="button"
            className="toast-banner__close"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {error && (
        <div className="error-callout" role="alert">
          {error}
        </div>
      )}

      <section className="panel" aria-labelledby="team-directory-heading">
        <div className="panel-header">
          <div>
            <h2 id="team-directory-heading" className="panel-title">
              {isAdmin ? 'User & Role Management' : 'Support Team Directory'}
            </h2>
            <p className="panel-subtitle">
              {isAdmin
                ? 'Authorized service desk accounts stored in SQLite'
                : 'Active support engineers eligible for incident assignment'}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="panel-body">
            <div className="page-stack">
              <div className="skeleton-row" />
              <div className="skeleton-row" />
              <div className="skeleton-row" />
            </div>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="incidents-table incidents-table--responsive">
              <thead>
                <tr>
                  <th>Name</th>
                  {isAdmin && <th>Email</th>}
                  <th>Role</th>
                  <th>Department</th>
                  <th>Job Title</th>
                  {isAdmin && <th>Status</th>}
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {users.map((member) => {
                  const roleMeta = ROLE_BADGE_MAP[member.role] || {
                    label: member.role,
                    variant: 'neutral',
                  };
                  const isBusy = pendingUserId === member.id;

                  return (
                    <tr key={member.id}>
                      <td data-label="Name">
                        <div style={{ fontWeight: 600, color: 'var(--color-slate-900)' }}>
                          {member.fullName}
                        </div>
                        {isAdmin && member.isDemo && (
                          <span className="origin-tag origin-tag--demo">Demo Account</span>
                        )}
                      </td>
                      {isAdmin && <td data-label="Email">{member.email}</td>}
                      <td data-label="Role">
                        {isAdmin ? (
                          <select
                            aria-label={`Role for ${member.fullName}`}
                            className="form-control"
                            style={{ width: 'auto', minWidth: '140px' }}
                            value={member.role}
                            disabled={isBusy}
                            onChange={(event) => handleRoleChange(member, event.target.value)}
                          >
                            <option value="admin">Administrator</option>
                            <option value="agent">Support Agent</option>
                            <option value="requester">Requester</option>
                          </select>
                        ) : (
                          <StatusBadge variant={roleMeta.variant}>{roleMeta.label}</StatusBadge>
                        )}
                      </td>
                      <td data-label="Department">{member.department || '—'}</td>
                      <td data-label="Job Title">{member.jobTitle || '—'}</td>
                      {isAdmin && (
                        <td data-label="Status">
                          <StatusBadge variant={member.isActive ? 'success' : 'danger'} showDot>
                            {member.isActive ? 'Active' : 'Inactive'}
                          </StatusBadge>
                        </td>
                      )}
                      {isAdmin && (
                        <td data-label="Actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(member)}
                          >
                            {member.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isCreateOpen && isAdmin && (
        <div className="modal-backdrop" onClick={closeCreateModal}>
          <div
            ref={createDialogRef}
            tabIndex={-1}
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-user-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <h2 id="create-user-title" className="modal-title">
                Create User Account
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsCreateOpen(false)}
                aria-label="Close modal"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} noValidate>
              <div className="modal-body">
                {formError && (
                  <div className="error-callout" role="alert">
                    {formError}
                  </div>
                )}

                <div className="form-grid-2">
                  <div className="form-field">
                    <label htmlFor="new-user-name" className="form-field__label">
                      Full Name *
                    </label>
                    <input
                      id="new-user-name"
                      type="text"
                      className="form-control"
                      value={formState.fullName}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="new-user-email" className="form-field__label">
                      Email *
                    </label>
                    <input
                      id="new-user-email"
                      type="email"
                      className="form-control"
                      value={formState.email}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, email: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="new-user-password" className="form-field__label">
                      Initial Password *
                    </label>
                    <input
                      id="new-user-password"
                      type="password"
                      className="form-control"
                      value={formState.password}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, password: e.target.value }))
                      }
                      placeholder="10+ chars, upper/lower/number"
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="new-user-role" className="form-field__label">
                      Role *
                    </label>
                    <select
                      id="new-user-role"
                      className="form-control"
                      value={formState.role}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, role: e.target.value }))
                      }
                    >
                      <option value="requester">Requester</option>
                      <option value="agent">Support Agent</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="new-user-dept" className="form-field__label">
                      Department
                    </label>
                    <input
                      id="new-user-dept"
                      type="text"
                      className="form-control"
                      value={formState.department}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, department: e.target.value }))
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="new-user-title" className="form-field__label">
                      Job Title
                    </label>
                    <input
                      id="new-user-title"
                      type="text"
                      className="form-control"
                      value={formState.jobTitle}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, jobTitle: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isCreating}>
                  {isCreating ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
