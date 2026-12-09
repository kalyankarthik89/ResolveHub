import { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './LoginPage.css';

export function LoginPage() {
  const { status, login, sessionNotice } = useAuth();
  const location = useLocation();
  const redirectTarget = location.state?.from || '/incidents';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (status === 'authenticated') {
    return <Navigate to={redirectTarget} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid work email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setServerError('');
    setIsSubmitting(true);

    try {
      await login({ email: trimmedEmail, password });
    } catch (error) {
      setServerError(error.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-heading">
        <div className="login-card__brand">
          <div className="login-card__logo" aria-hidden="true">
            <ShieldCheck size={22} />
          </div>
          <div>
            <div className="login-card__title">ResolveHub</div>
            <div className="login-card__subtitle">IT Service Desk &amp; Incident Management</div>
          </div>
        </div>

        <form className="login-card__body" onSubmit={handleSubmit} noValidate>
          <div>
            <h1 id="login-heading" className="login-card__heading">
              Sign in to your workspace
            </h1>
            <p className="login-card__desc">
              Authenticated server-side session access for service desk operations.
            </p>
          </div>

          {sessionNotice && (
            <div className="login-notice" role="status">
              {sessionNotice}
            </div>
          )}

          {serverError && (
            <div className="error-callout" role="alert">
              {serverError}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="login-email" className="form-field__label">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="form-control"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="name@resolvehub.demo"
              required
            />
            {fieldErrors.email && (
              <span className="form-field__error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="login-password" className="form-field__label">
              Password
            </label>
            <div className="password-input-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="form-control"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="form-field__error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={isSubmitting}
          >
            <Lock size={15} aria-hidden="true" />
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="login-card__footer">
          Self-registration is disabled. Contact a ResolveHub Administrator for account access.
        </div>
      </section>
    </main>
  );
}
