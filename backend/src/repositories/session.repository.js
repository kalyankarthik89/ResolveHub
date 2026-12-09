export function createSessionRecord(
  db,
  { tokenHash, userId, csrfToken, userAgent = null, ipAddress = null, expiresAt, createdAt }
) {
  const result = db
    .prepare(
      `INSERT INTO sessions (
         token_hash, user_id, csrf_token, user_agent, ip_address, expires_at, created_at, last_seen_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(tokenHash, userId, csrfToken, userAgent, ipAddress, expiresAt, createdAt, createdAt);

  return Number(result.lastInsertRowid);
}

export function findActiveSessionByTokenHash(db, tokenHash, nowIso) {
  const row = db
    .prepare(
      `SELECT
         s.id AS sessionId,
         s.user_id AS userId,
         s.csrf_token AS csrfToken,
         s.expires_at AS expiresAt,
         s.revoked_at AS revokedAt,
         u.full_name AS fullName,
         u.email AS email,
         u.role AS role,
         u.department AS department,
         u.job_title AS jobTitle,
         u.is_active AS isActive,
         u.is_demo AS isDemo,
         u.created_at AS createdAt
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > ?
         AND u.is_active = 1`
    )
    .get(tokenHash, nowIso);

  if (!row) return null;

  return {
    session: {
      id: row.sessionId,
      userId: row.userId,
      csrfToken: row.csrfToken,
      expiresAt: row.expiresAt,
    },
    user: {
      id: row.userId,
      fullName: row.fullName,
      email: row.email,
      role: row.role,
      department: row.department,
      jobTitle: row.jobTitle,
      isActive: Boolean(row.isActive),
      isDemo: Boolean(row.isDemo),
      createdAt: row.createdAt,
    },
  };
}

export function touchSession(db, sessionId, nowIso) {
  db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').run(nowIso, sessionId);
}

export function revokeSessionById(db, sessionId, nowIso) {
  return db
    .prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
    .run(nowIso, sessionId).changes;
}

export function revokeSessionByTokenHash(db, tokenHash, nowIso) {
  return db
    .prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
    .run(nowIso, tokenHash).changes;
}

export function revokeAllUserSessions(db, userId, nowIso, { exceptSessionId = null } = {}) {
  if (exceptSessionId !== null) {
    return db
      .prepare(
        'UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND id != ? AND revoked_at IS NULL'
      )
      .run(nowIso, userId, exceptSessionId).changes;
  }

  return db
    .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
    .run(nowIso, userId).changes;
}
