import { env } from '../config/env.js';
import { forbidden, unauthorized } from '../errors/AppError.js';
import { findActiveSessionByTokenHash, touchSession } from '../repositories/session.repository.js';
import { clearSessionCookie, parseCookies, SESSION_COOKIE_NAME } from '../security/cookies.js';
import { hashSessionToken } from '../security/crypto.js';

export function attachSession(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE_NAME];

  if (!rawToken) {
    req.user = null;
    req.session = null;
    return next();
  }

  const tokenHash = hashSessionToken(rawToken, env.sessionSecret);
  const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const active = findActiveSessionByTokenHash(req.db, tokenHash, nowIso);

  if (!active) {
    clearSessionCookie(res, { secure: env.cookieSecure });
    req.user = null;
    req.session = null;
    return next();
  }

  req.user = active.user;
  req.session = active.session;
  req.rawSessionToken = rawToken;

  touchSession(req.db, active.session.id, nowIso);
  return next();
}

export function requireAuth(req, _res, next) {
  if (!req.user || !req.session) {
    return next(unauthorized('Authentication required.', 'UNAUTHENTICATED'));
  }
  return next();
}

export function requireRole(...allowedRoles) {
  return function roleGuard(req, _res, next) {
    if (!req.user || !req.session) {
      return next(unauthorized('Authentication required.', 'UNAUTHENTICATED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(forbidden('You do not have permission to perform this action.', 'FORBIDDEN'));
    }
    return next();
  };
}
