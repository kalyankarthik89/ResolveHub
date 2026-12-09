const USER_SELECT_COLUMNS = `
  id,
  full_name AS fullName,
  email,
  role,
  department,
  job_title AS jobTitle,
  is_active AS isActive,
  is_demo AS isDemo,
  created_at AS createdAt
`;

function mapUserRow(row) {
  if (!row) return null;
  return {
    ...row,
    isActive: Boolean(row.isActive),
    isDemo: Boolean(row.isDemo),
  };
}

export function listUsers(db, { role, assignableOnly = false, activeOnly = false } = {}) {
  const conditions = [];
  const params = [];

  if (activeOnly) {
    conditions.push('is_active = 1');
  }

  if (role) {
    conditions.push('role = ?');
    params.push(role);
  } else if (assignableOnly) {
    conditions.push("role IN ('admin', 'agent')");
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT ${USER_SELECT_COLUMNS}
       FROM users
       ${whereClause}
       ORDER BY
         CASE role WHEN 'admin' THEN 1 WHEN 'agent' THEN 2 ELSE 3 END ASC,
         full_name ASC`
    )
    .all(...params);

  return rows.map(mapUserRow);
}

/**
 * Minimal assignable directory for support agents (no email or inactive user metadata).
 */
export function listMinimalAssignableUsers(db) {
  return db
    .prepare(
      `SELECT
         id,
         full_name AS fullName,
         role,
         department,
         job_title AS jobTitle
       FROM users
       WHERE is_active = 1 AND role IN ('admin', 'agent')
       ORDER BY
         CASE role WHEN 'admin' THEN 1 WHEN 'agent' THEN 2 ELSE 3 END ASC,
         full_name ASC`
    )
    .all();
}

export function findUserById(db, id) {
  const row = db
    .prepare(`SELECT ${USER_SELECT_COLUMNS} FROM users WHERE id = ?`)
    .get(id);
  return mapUserRow(row);
}

export function findUserByEmail(db, email) {
  const row = db
    .prepare(`SELECT ${USER_SELECT_COLUMNS} FROM users WHERE lower(email) = lower(?)`)
    .get(email);
  return mapUserRow(row);
}

/**
 * Internal auth-only queries returning passwordHash for verification.
 */
export function findAuthUserByEmail(db, email) {
  const row = db
    .prepare(
      `SELECT ${USER_SELECT_COLUMNS}, password_hash AS passwordHash
       FROM users
       WHERE lower(email) = lower(?)`
    )
    .get(email);
  if (!row) return null;
  return {
    ...mapUserRow(row),
    passwordHash: row.passwordHash,
  };
}

export function findAuthUserById(db, id) {
  const row = db
    .prepare(
      `SELECT ${USER_SELECT_COLUMNS}, password_hash AS passwordHash
       FROM users
       WHERE id = ?`
    )
    .get(id);
  if (!row) return null;
  return {
    ...mapUserRow(row),
    passwordHash: row.passwordHash,
  };
}

export function countActiveAdmins(db) {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND is_active = 1")
    .get();
  return row.count;
}

export function insertUser(
  db,
  { fullName, email, passwordHash, role, department, jobTitle, isDemo = 0, createdAt }
) {
  const result = db
    .prepare(
      `INSERT INTO users (
         full_name, email, password_hash, role, department, job_title, is_active, is_demo, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
    )
    .run(
      fullName,
      email,
      passwordHash,
      role,
      department ?? null,
      jobTitle ?? null,
      isDemo ? 1 : 0,
      createdAt,
      createdAt
    );

  return findUserById(db, Number(result.lastInsertRowid));
}

const USER_UPDATABLE_MAP = {
  fullName: 'full_name',
  role: 'role',
  department: 'department',
  jobTitle: 'job_title',
  updatedAt: 'updated_at',
};

export function updateUserFields(db, id, updates) {
  const assignments = [];
  const params = [];

  for (const [key, value] of Object.entries(updates)) {
    if (key === 'isActive') {
      assignments.push('is_active = ?');
      params.push(value ? 1 : 0);
      continue;
    }
    const column = USER_UPDATABLE_MAP[key];
    if (column) {
      assignments.push(`${column} = ?`);
      params.push(value);
    }
  }

  if (assignments.length === 0) return findUserById(db, id);

  params.push(id);
  db.prepare(`UPDATE users SET ${assignments.join(', ')} WHERE id = ?`).run(...params);
  return findUserById(db, id);
}

export function updateUserPasswordHash(db, id, passwordHash, updatedAt) {
  return db
    .prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
    .run(passwordHash, updatedAt, id).changes;
}
