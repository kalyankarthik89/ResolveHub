import { badRequest, conflict, notFound } from '../errors/AppError.js';
import { revokeAllUserSessions } from '../repositories/session.repository.js';
import {
  countActiveAdmins,
  findUserByEmail,
  findUserById,
  insertUser,
  listMinimalAssignableUsers,
  listUsers,
  updateUserFields,
} from '../repositories/user.repository.js';
import { hashPassword } from '../security/crypto.js';
import { validateCreateUserPayload, validateUpdateUserPayload } from '../validators/auth.validator.js';
import { parsePositiveInt, validateUsersQuery } from '../validators/incident.validator.js';

function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function getUsersForActor(db, actor, rawQuery) {
  const filters = validateUsersQuery(rawQuery);

  if (actor.role === 'admin') {
    // Admin sees full directory (including inactive unless ?activeOnly=true)
    const activeOnly = rawQuery?.activeOnly === 'true';
    return listUsers(db, {
      role: filters.role,
      assignableOnly: filters.assignableOnly,
      activeOnly,
    });
  }

  // Support agents receive minimal assignable directory only
  return listMinimalAssignableUsers(db);
}

export async function createUserAccount(db, rawBody) {
  const payload = validateCreateUserPayload(rawBody);
  const existing = findUserByEmail(db, payload.email);
  if (existing) {
    throw conflict(`An account with email "${payload.email}" already exists.`, 'EMAIL_EXISTS');
  }

  const passwordHash = await hashPassword(payload.password);
  const createdAt = nowIso();

  return insertUser(db, {
    fullName: payload.fullName,
    email: payload.email,
    passwordHash,
    role: payload.role,
    department: payload.department,
    jobTitle: payload.jobTitle,
    isDemo: 0,
    createdAt,
  });
}

export function updateUserAccount(db, rawId, rawBody) {
  const id = parsePositiveInt(rawId, 'id');
  const payload = validateUpdateUserPayload(rawBody);

  const runUpdate = db.transaction(() => {
    const existing = findUserById(db, id);
    if (!existing) {
      throw notFound(`User #${id} was not found.`, 'USER_NOT_FOUND');
    }

    const willDemoteAdmin =
      existing.role === 'admin' &&
      existing.isActive &&
      ((payload.role !== undefined && payload.role !== 'admin') ||
        payload.isActive === false);

    if (willDemoteAdmin && countActiveAdmins(db) <= 1) {
      throw conflict(
        'Cannot deactivate or demote the last active administrator.',
        'LAST_ADMIN_PROTECTED'
      );
    }

    const timestamp = nowIso();
    const updates = { ...payload, updatedAt: timestamp };
    const updated = updateUserFields(db, id, updates);

    const privilegesChanged =
      (payload.role !== undefined && payload.role !== existing.role) ||
      (payload.isActive !== undefined && payload.isActive !== existing.isActive);

    if (privilegesChanged) {
      revokeAllUserSessions(db, id, timestamp);
    }

    return updated;
  });

  return runUpdate();
}
