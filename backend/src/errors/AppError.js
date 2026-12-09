export class AppError extends Error {
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

export function badRequest(message, details, code = 'VALIDATION_ERROR') {
  return new AppError(400, code, message, details);
}

export function unauthorized(message = 'Authentication required.', code = 'UNAUTHENTICATED') {
  return new AppError(401, code, message);
}

export function forbidden(
  message = 'You do not have permission to perform this action.',
  code = 'FORBIDDEN'
) {
  return new AppError(403, code, message);
}

export function notFound(message, code = 'NOT_FOUND') {
  return new AppError(404, code, message);
}

export function conflict(message, code = 'CONFLICT') {
  return new AppError(409, code, message);
}
