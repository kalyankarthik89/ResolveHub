import { useState } from 'react';
import { KeyRound, RefreshCw } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import '../components/incidents/Incidents.css';
import { changePassword } from '../services/apiClient';
import './Pages.css';

export function SettingsPage() {
  const { healthState, onRefreshHealth } = useOutletContext();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdStatus, setPwdStatus] = useState(null);
  const [isUpdatingPwd, setIsUpdatingPwd] = useState(false);

  async function handleChangePassword(event) {
    event.preventDefault();
    setPwdStatus(null);

    if (!currentPassword) {
      setPwdStatus({ type: 'error', message: 'Current password is required.' });
      return;
    }
    if (newPassword.length < 10) {
      setPwdStatus({
        type: 'error',
        message:
          'New password must be at least 10 characters and include uppercase, lowercase, and a number or symbol.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setIsUpdatingPwd(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdStatus({
        type: 'success',
        message: 'Password updated successfully. Other active sessions were invalidated.',
      });
    } catch (error) {
      setPwdStatus({
        type: 'error',
        message: error.message || 'Unable to change password.',
      });
    } finally {
      setIsUpdatingPwd(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="panel" aria-labelledby="security-password-heading">
        <div className="panel-header">
          <div>
            <h2 id="security-password-heading" className="panel-title">
              Account Security &amp; Password
            </h2>
            <p className="panel-subtitle">
              Update your password. Changing your password rotates your session and revokes other
              active sessions.
            </p>
          </div>
          <KeyRound size={18} color="#475569" aria-hidden="true" />
        </div>

        <form className="panel-body page-stack" onSubmit={handleChangePassword} noValidate>
          {pwdStatus && (
            <div
              className={`toast-banner ${
                pwdStatus.type === 'error' ? 'toast-banner--error' : 'toast-banner--success'
              }`}
              role={pwdStatus.type === 'error' ? 'alert' : 'status'}
            >
              <span>{pwdStatus.message}</span>
            </div>
          )}

          <div className="grid-3">
            <div className="form-field">
              <label htmlFor="current-password" className="form-field__label">
                Current Password
              </label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                className="form-control"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="new-password" className="form-field__label">
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                className="form-control"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="10+ chars, upper/lower/number"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="confirm-password" className="form-field__label">
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={isUpdatingPwd}>
              {isUpdatingPwd ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      <section className="panel" aria-labelledby="diagnostics-heading">
        <div className="panel-header">
          <div>
            <h2 id="diagnostics-heading" className="panel-title">
              Backend Health Payload Diagnostics
            </h2>
            <p className="panel-subtitle">
              Raw JSON response returned by <code>GET /api/health</code>
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onRefreshHealth}
            disabled={healthState.status === 'loading'}
          >
            <RefreshCw size={14} aria-hidden="true" />
            Refresh
          </button>
        </div>
        <div className="panel-body">
          {healthState.status === 'error' ? (
            <div className="error-callout" role="alert">
              {healthState.error}
            </div>
          ) : (
            <pre className="code-block">
              {JSON.stringify(healthState.data ?? { status: 'loading' }, null, 2)}
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}
