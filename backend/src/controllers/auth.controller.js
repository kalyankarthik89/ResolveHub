import { env } from '../config/env.js';
import {
  clearSessionCookie,
  parseCookies,
  SESSION_COOKIE_NAME,
  setSessionCookie,
} from '../security/cookies.js';
import {
  changeCurrentUserPassword,
  loginWithPassword,
  logoutSession,
} from '../services/auth.service.js';

export async function loginHandler(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  const priorRawSessionToken = cookies[SESSION_COOKIE_NAME] || null;

  const result = await loginWithPassword(req.db, req.body, {
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
    priorRawSessionToken,
  });

  setSessionCookie(res, result.rawSessionToken, {
    maxAgeMs: result.maxAgeMs,
    secure: env.cookieSecure,
  });

  res.status(200).json({
    data: {
      user: result.user,
      csrfToken: result.csrfToken,
      expiresAt: result.expiresAt,
    },
  });
}

export function logoutHandler(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  logoutSession(req.db, {
    sessionId: req.session?.id,
    rawSessionToken: req.rawSessionToken || cookies[SESSION_COOKIE_NAME],
  });

  clearSessionCookie(res, { secure: env.cookieSecure });
  res.status(200).json({ data: { loggedOut: true } });
}

export function meHandler(req, res) {
  res.status(200).json({
    data: {
      user: req.user,
      csrfToken: req.session.csrfToken,
      expiresAt: req.session.expiresAt,
    },
  });
}

export async function changePasswordHandler(req, res) {
  const result = await changeCurrentUserPassword(req.db, {
    userId: req.user.id,
    currentSessionId: req.session.id,
    rawBody: req.body,
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  });

  setSessionCookie(res, result.rawSessionToken, {
    maxAgeMs: result.maxAgeMs,
    secure: env.cookieSecure,
  });

  res.status(200).json({
    data: {
      user: result.user,
      csrfToken: result.csrfToken,
      expiresAt: result.expiresAt,
      passwordChanged: true,
    },
  });
}
