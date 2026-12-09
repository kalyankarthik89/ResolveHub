import { forbidden } from '../errors/AppError.js';
import { safeEqualStrings } from '../security/crypto.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function extractOrigin(headerValue) {
  if (!headerValue || typeof headerValue !== 'string') return null;
  try {
    return new URL(headerValue).origin;
  } catch {
    return null;
  }
}

export function createCsrfAndOriginMiddleware({ allowedOrigins }) {
  const allowSet = new Set(allowedOrigins.filter(Boolean));

  return function csrfAndOriginGuard(req, _res, next) {
    if (!STATE_CHANGING_METHODS.has(req.method)) {
      return next();
    }

    const requestOrigin =
      extractOrigin(req.headers.origin) || extractOrigin(req.headers.referer);
    if (requestOrigin && !allowSet.has(requestOrigin)) {
      return next(
        forbidden('Cross-origin state-changing request rejected.', 'ORIGIN_REJECTED')
      );
    }

    // Login establishes a new session (protected by Origin + SameSite cookie + rate limiter).
    if (req.path === '/auth/login') {
      return next();
    }

    // Logout without an active session is a harmless cookie clear; when authenticated, require CSRF token.
    if (req.path === '/auth/logout' && !req.session) {
      return next();
    }

    if (req.session) {
      const providedToken = req.headers['x-csrf-token'];
      if (
        typeof providedToken !== 'string' ||
        !safeEqualStrings(providedToken, req.session.csrfToken)
      ) {
        return next(forbidden('Invalid or missing CSRF token.', 'CSRF_TOKEN_INVALID'));
      }
    }

    return next();
  };
}
