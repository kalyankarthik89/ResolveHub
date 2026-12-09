import { env } from '../config/env.js';

// Express requires 4 parameters on error-handling middleware to recognize it.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const code = err.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');
  const message =
    statusCode >= 500 && env.isProduction
      ? 'An unexpected internal error occurred.'
      : err.message || 'An unexpected error occurred.';

  if (env.nodeEnv !== 'test') {
    // Log sanitized metadata only; never log cookies, CSRF tokens, or request bodies containing passwords.
    console.error('[API Error]', {
      method: req.method,
      path: req.path,
      statusCode,
      code,
      message,
    });
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(err.details ? { details: err.details } : {}),
    },
  });
}
