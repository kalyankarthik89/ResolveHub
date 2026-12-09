import { env } from '../config/env.js';
import { unauthorized } from '../errors/AppError.js';
import {
  createSessionRecord,
  revokeAllUserSessions,
  revokeSessionById,
  revokeSessionByTokenHash,
} from '../repositories/session.repository.js';
import { findAuthUserByEmail, findAuthUserById, updateUserPasswordHash } from '../repositories/user.repository.js';
import {
  generateOpaqueToken,
  hashPassword,
  hashSessionToken,
  verifyDummyPassword,
  verifyPassword,
} from '../security/crypto.js';
import { validateChangePasswordPayload, validateLoginPayload } from '../validators/auth.validator.js';

function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function addHoursIso(baseDate, hours) {
  return new Date(baseDate.getTime() + hours * 3600 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z');
}

function sanitizeUser(userRow) {
  return {
    id: userRow.id,
    fullName: userRow.fullName,
    email: userRow.email,
    role: userRow.role,
    department: userRow.department,
    jobTitle: userRow.jobTitle,
    isActive: Boolean(userRow.isActive),
    isDemo: Boolean(userRow.isDemo),
    createdAt: userRow.createdAt,
  };
}

export async function loginWithPassword(
  db,
  rawBody,
  { userAgent = null, ipAddress = null, priorRawSessionToken = null } = {}
) {
  const { email, password } = validateLoginPayload(rawBody);
  const userRow = findAuthUserByEmail(db, email);

  if (!userRow || !userRow.isActive) {
    await verifyDummyPassword();
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isMatch = await verifyPassword(password, userRow.passwordHash);
  if (!isMatch) {
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const now = new Date();
  const createdAt = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const maxAgeMs = env.sessionTtlHours * 3600 * 1000;
  const expiresAt = addHoursIso(now, env.sessionTtlHours);

  const rawSessionToken = generateOpaqueToken(32);
  const tokenHash = hashSessionToken(rawSessionToken, env.sessionSecret);
  const csrfToken = generateOpaqueToken(24);

  const runSessionCreate = db.transaction(() => {
    if (priorRawSessionToken) {
      const priorHash = hashSessionToken(priorRawSessionToken, env.sessionSecret);
      revokeSessionByTokenHash(db, priorHash, createdAt);
    }

    createSessionRecord(db, {
      tokenHash,
      userId: userRow.id,
      csrfToken,
      userAgent: userAgent ? String(userAgent).slice(0, 255) : null,
      ipAddress: ipAddress ? String(ipAddress).slice(0, 64) : null,
      expiresAt,
      createdAt,
    });
  });

  runSessionCreate();

  return {
    user: sanitizeUser(userRow),
    csrfToken,
    expiresAt,
    rawSessionToken,
    maxAgeMs,
  };
}

export function logoutSession(db, { sessionId, rawSessionToken } = {}) {
  const timestamp = nowIso();
  if (sessionId) {
    revokeSessionById(db, sessionId, timestamp);
  } else if (rawSessionToken) {
    const tokenHash = hashSessionToken(rawSessionToken, env.sessionSecret);
    revokeSessionByTokenHash(db, tokenHash, timestamp);
  }
}

export async function changeCurrentUserPassword(
  db,
  { userId, currentSessionId, rawBody, userAgent = null, ipAddress = null }
) {
  const { currentPassword, newPassword } = validateChangePasswordPayload(rawBody);
  const userRow = findAuthUserById(db, userId);

  if (!userRow || !userRow.isActive) {
    throw unauthorized('Authentication required.', 'UNAUTHENTICATED');
  }

  const isMatch = await verifyPassword(currentPassword, userRow.passwordHash);
  if (!isMatch) {
    throw unauthorized('Current password is incorrect.', 'INVALID_CREDENTIALS');
  }

  const newHash = await hashPassword(newPassword);
  const now = new Date();
  const timestamp = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const maxAgeMs = env.sessionTtlHours * 3600 * 1000;
  const expiresAt = addHoursIso(now, env.sessionTtlHours);

  const rawSessionToken = generateOpaqueToken(32);
  const tokenHash = hashSessionToken(rawSessionToken, env.sessionSecret);
  const csrfToken = generateOpaqueToken(24);

  const runRotate = db.transaction(() => {
    updateUserPasswordHash(db, userId, newHash, timestamp);
    revokeAllUserSessions(db, userId, timestamp);
    createSessionRecord(db, {
      tokenHash,
      userId,
      csrfToken,
      userAgent: userAgent ? String(userAgent).slice(0, 255) : null,
      ipAddress: ipAddress ? String(ipAddress).slice(0, 64) : null,
      expiresAt,
      createdAt: timestamp,
    });
  });

  runRotate();

  return {
    user: sanitizeUser(userRow),
    csrfToken,
    expiresAt,
    rawSessionToken,
    maxAgeMs,
  };
}
