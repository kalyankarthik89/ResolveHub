import { badRequest } from '../errors/AppError.js';

export const USER_ROLES = ['admin', 'agent', 'requester'];

export function validateEmail(rawEmail) {
  if (typeof rawEmail !== 'string') {
    throw badRequest('email is required.', [{ field: 'email', message: 'Required' }]);
  }
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw badRequest('Please enter a valid email address.', [
      { field: 'email', message: 'Invalid email format' },
    ]);
  }
  return email;
}

export function validateStrongPassword(password, fieldName = 'password') {
  if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
    throw badRequest(`${fieldName} must be between 10 and 128 characters.`, [
      { field: fieldName, message: 'Must be 10–128 characters' },
    ]);
  }
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password);

  if (!hasUpper || !hasLower || !hasNumberOrSymbol) {
    throw badRequest(
      `${fieldName} must include uppercase, lowercase, and at least one number or special character.`,
      [{ field: fieldName, message: 'Password complexity requirements not met' }]
    );
  }
  return password;
}

export function validateLoginPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object.');
  }

  const email = validateEmail(body.email);
  if (typeof body.password !== 'string' || body.password.length === 0) {
    throw badRequest('password is required.', [{ field: 'password', message: 'Required' }]);
  }

  return { email, password: body.password };
}

export function validateChangePasswordPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object.');
  }

  if (typeof body.currentPassword !== 'string' || body.currentPassword.length === 0) {
    throw badRequest('currentPassword is required.', [
      { field: 'currentPassword', message: 'Required' },
    ]);
  }

  const newPassword = validateStrongPassword(body.newPassword, 'newPassword');
  if (body.currentPassword === newPassword) {
    throw badRequest('New password must differ from current password.', [
      { field: 'newPassword', message: 'Must differ from current password' },
    ]);
  }

  return {
    currentPassword: body.currentPassword,
    newPassword,
  };
}

export function validateCreateUserPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object.');
  }

  if (typeof body.fullName !== 'string' || body.fullName.trim().length < 2 || body.fullName.trim().length > 120) {
    throw badRequest('fullName must be between 2 and 120 characters.', [
      { field: 'fullName', message: 'Must be 2–120 characters' },
    ]);
  }

  const email = validateEmail(body.email);
  const password = validateStrongPassword(body.password, 'password');

  if (!USER_ROLES.includes(body.role)) {
    throw badRequest(`Invalid role. Allowed values: ${USER_ROLES.join(', ')}.`, [
      { field: 'role', message: 'Invalid role' },
    ]);
  }

  const department =
    typeof body.department === 'string' && body.department.trim()
      ? body.department.trim().slice(0, 100)
      : null;
  const jobTitle =
    typeof body.jobTitle === 'string' && body.jobTitle.trim()
      ? body.jobTitle.trim().slice(0, 100)
      : null;

  return {
    fullName: body.fullName.trim(),
    email,
    password,
    role: body.role,
    department,
    jobTitle,
  };
}

export function validateUpdateUserPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object.');
  }

  const allowedKeys = ['role', 'isActive', 'department', 'jobTitle', 'fullName'];
  const hasAny = allowedKeys.some((key) => Object.prototype.hasOwnProperty.call(body, key));
  if (!hasAny) {
    throw badRequest('At least one user field must be provided.');
  }

  const parsed = {};

  if (Object.prototype.hasOwnProperty.call(body, 'role')) {
    if (!USER_ROLES.includes(body.role)) {
      throw badRequest(`Invalid role. Allowed values: ${USER_ROLES.join(', ')}.`, [
        { field: 'role', message: 'Invalid role' },
      ]);
    }
    parsed.role = body.role;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'isActive')) {
    if (typeof body.isActive !== 'boolean') {
      throw badRequest('isActive must be a boolean.', [
        { field: 'isActive', message: 'Must be boolean' },
      ]);
    }
    parsed.isActive = body.isActive;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'fullName')) {
    if (typeof body.fullName !== 'string' || body.fullName.trim().length < 2 || body.fullName.trim().length > 120) {
      throw badRequest('fullName must be between 2 and 120 characters.', [
        { field: 'fullName', message: 'Must be 2–120 characters' },
      ]);
    }
    parsed.fullName = body.fullName.trim();
  }

  if (Object.prototype.hasOwnProperty.call(body, 'department')) {
    parsed.department =
      body.department === null || body.department === ''
        ? null
        : String(body.department).trim().slice(0, 100);
  }

  if (Object.prototype.hasOwnProperty.call(body, 'jobTitle')) {
    parsed.jobTitle =
      body.jobTitle === null || body.jobTitle === ''
        ? null
        : String(body.jobTitle).trim().slice(0, 100);
  }

  return parsed;
}
