import { SORT_COLUMN_MAP } from '../constants/incident.constants.js';

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function mapIncidentSummary(row) {
  return {
    id: row.id,
    ticketNumber: row.ticketNumber,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    impact: row.impact,
    urgency: row.urgency,
    status: row.status,
    requesterId: row.requesterId,
    requesterName: row.requesterName,
    assigneeId: row.assigneeId,
    assigneeName: row.assigneeName,
    isDemo: Boolean(row.isDemo),
    isSimulated: Boolean(row.isSimulated),
    m365Platform: row.m365Platform || null,
    scenarioRef: row.scenarioRef || null,
    slaDueAt: row.slaDueAt,
    resolvedAt: row.resolvedAt,
    closedAt: row.closedAt,
    archivedAt: row.archivedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    commentCount: row.commentCount ?? 0,
  };
}

export function listIncidents(
  db,
  {
    page,
    limit,
    search,
    status,
    priority,
    category,
    m365Platform,
    assigneeId,
    requesterId,
    sortBy,
    sortOrder,
    includeArchived = false,
    publicCommentCountOnly = false,
  }
) {
  const conditions = [];
  const params = [];

  if (!includeArchived) {
    conditions.push('i.archived_at IS NULL');
  }

  if (typeof requesterId === 'number') {
    conditions.push('i.requester_id = ?');
    params.push(requesterId);
  }

  if (status) {
    conditions.push('i.status = ?');
    params.push(status);
  }

  if (priority) {
    conditions.push('i.priority = ?');
    params.push(priority);
  }

  if (category) {
    conditions.push('i.category = ?');
    params.push(category);
  }

  if (m365Platform) {
    conditions.push('i.m365_platform = ?');
    params.push(m365Platform);
  }

  if (assigneeId === 'unassigned') {
    conditions.push('i.assignee_id IS NULL');
  } else if (typeof assigneeId === 'number') {
    conditions.push('i.assignee_id = ?');
    params.push(assigneeId);
  }

  if (search) {
    const pattern = `%${escapeLikePattern(search)}%`;
    conditions.push(
      "(i.ticket_number LIKE ? ESCAPE '\\' OR i.title LIKE ? ESCAPE '\\' OR i.description LIKE ? ESCAPE '\\' OR COALESCE(assignee.full_name, '') LIKE ? ESCAPE '\\')"
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortExpr = SORT_COLUMN_MAP[sortBy] || SORT_COLUMN_MAP.createdAt;
  const orderDir = sortOrder === 'asc' ? 'ASC' : 'DESC';
  const offset = (page - 1) * limit;

  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS total
       FROM incidents i
       LEFT JOIN users assignee ON assignee.id = i.assignee_id
       ${whereClause}`
    )
    .get(...params);

  const commentFilter = publicCommentCountOnly ? 'AND c.is_internal = 0' : '';

  const rows = db
    .prepare(
      `SELECT
         i.id,
         i.ticket_number AS ticketNumber,
         i.title,
         i.description,
         i.category,
         i.priority,
         i.impact,
         i.urgency,
         i.status,
         i.requester_id AS requesterId,
         requester.full_name AS requesterName,
         i.assignee_id AS assigneeId,
         assignee.full_name AS assigneeName,
         i.is_demo AS isDemo,
         i.is_simulated AS isSimulated,
         i.m365_platform AS m365Platform,
         i.scenario_ref AS scenarioRef,
         i.sla_due_at AS slaDueAt,
         i.resolved_at AS resolvedAt,
         i.closed_at AS closedAt,
         i.archived_at AS archivedAt,
         i.created_at AS createdAt,
         i.updated_at AS updatedAt,
         (
           SELECT COUNT(*)
           FROM incident_comments c
           WHERE c.incident_id = i.id ${commentFilter}
         ) AS commentCount
       FROM incidents i
       INNER JOIN users requester ON requester.id = i.requester_id
       LEFT JOIN users assignee ON assignee.id = i.assignee_id
       ${whereClause}
       ORDER BY ${sortExpr} ${orderDir}, i.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  return {
    items: rows.map(mapIncidentSummary),
    total: totalRow.total,
  };
}

export function findIncidentById(db, id, { includeArchived = false } = {}) {
  const archivedFilter = includeArchived ? '' : 'AND i.archived_at IS NULL';
  const row = db
    .prepare(
      `SELECT
         i.id,
         i.ticket_number AS ticketNumber,
         i.title,
         i.description,
         i.category,
         i.priority,
         i.impact,
         i.urgency,
         i.status,
         i.requester_id AS requesterId,
         requester.full_name AS requesterName,
         requester.email AS requesterEmail,
         requester.department AS requesterDepartment,
         i.assignee_id AS assigneeId,
         assignee.full_name AS assigneeName,
         assignee.email AS assigneeEmail,
         assignee.department AS assigneeDepartment,
         i.is_demo AS isDemo,
         i.is_simulated AS isSimulated,
         i.m365_platform AS m365Platform,
         i.scenario_ref AS scenarioRef,
         i.sla_due_at AS slaDueAt,
         i.resolved_at AS resolvedAt,
         i.closed_at AS closedAt,
         i.archived_at AS archivedAt,
         i.created_at AS createdAt,
         i.updated_at AS updatedAt
       FROM incidents i
       INNER JOIN users requester ON requester.id = i.requester_id
       LEFT JOIN users assignee ON assignee.id = i.assignee_id
       WHERE i.id = ? ${archivedFilter}`
    )
    .get(id);

  if (!row) return null;

  return {
    id: row.id,
    ticketNumber: row.ticketNumber,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    impact: row.impact,
    urgency: row.urgency,
    status: row.status,
    requesterId: row.requesterId,
    requesterName: row.requesterName,
    requester: {
      id: row.requesterId,
      fullName: row.requesterName,
      email: row.requesterEmail,
      department: row.requesterDepartment,
    },
    assigneeId: row.assigneeId,
    assigneeName: row.assigneeName,
    assignee: row.assigneeId
      ? {
          id: row.assigneeId,
          fullName: row.assigneeName,
          email: row.assigneeEmail,
          department: row.assigneeDepartment,
        }
      : null,
    isDemo: Boolean(row.isDemo),
    isSimulated: Boolean(row.isSimulated),
    m365Platform: row.m365Platform || null,
    scenarioRef: row.scenarioRef || null,
    slaDueAt: row.slaDueAt,
    resolvedAt: row.resolvedAt,
    closedAt: row.closedAt,
    archivedAt: row.archivedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function getNextTicketNumber(db) {
  const row = db
    .prepare(
      `SELECT COALESCE(MAX(CAST(SUBSTR(ticket_number, 5) AS INTEGER)), 1000) AS maxNum
       FROM incidents
       WHERE ticket_number GLOB 'INC-[0-9]*'`
    )
    .get();
  return `INC-${row.maxNum + 1}`;
}

export function insertIncident(
  db,
  {
    ticketNumber,
    title,
    description,
    category,
    priority,
    impact,
    urgency,
    status,
    requesterId,
    assigneeId,
    isDemo = 0,
    isSimulated = 0,
    m365Platform = null,
    scenarioRef = null,
    slaDueAt,
    createdAt,
    updatedAt,
  }
) {
  const result = db
    .prepare(
      `INSERT INTO incidents (
         ticket_number, title, description, category, priority, impact, urgency,
         status, requester_id, assignee_id, is_demo, is_simulated, m365_platform, scenario_ref,
         sla_due_at, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      ticketNumber,
      title,
      description,
      category,
      priority,
      impact,
      urgency,
      status,
      requesterId,
      assigneeId ?? null,
      isDemo ? 1 : 0,
      isSimulated ? 1 : 0,
      m365Platform || null,
      scenarioRef || null,
      slaDueAt,
      createdAt,
      updatedAt
    );

  return Number(result.lastInsertRowid);
}

const UPDATABLE_COLUMN_MAP = {
  title: 'title',
  description: 'description',
  category: 'category',
  priority: 'priority',
  impact: 'impact',
  urgency: 'urgency',
  status: 'status',
  assigneeId: 'assignee_id',
  m365Platform: 'm365_platform',
  slaDueAt: 'sla_due_at',
  resolvedAt: 'resolved_at',
  closedAt: 'closed_at',
  updatedAt: 'updated_at',
};

export function updateIncidentFields(db, id, updates) {
  const assignments = [];
  const params = [];

  for (const [key, value] of Object.entries(updates)) {
    const column = UPDATABLE_COLUMN_MAP[key];
    if (column) {
      assignments.push(`${column} = ?`);
      params.push(value);
    }
  }

  if (assignments.length === 0) return 0;

  params.push(id);
  const result = db
    .prepare(`UPDATE incidents SET ${assignments.join(', ')} WHERE id = ? AND archived_at IS NULL`)
    .run(...params);

  return result.changes;
}

export function archiveIncidentRecord(db, id, archivedAt) {
  const result = db
    .prepare(
      `UPDATE incidents
       SET archived_at = ?, updated_at = ?
       WHERE id = ? AND archived_at IS NULL`
    )
    .run(archivedAt, archivedAt, id);
  return result.changes;
}

export function listCommentsByIncidentId(db, incidentId, { publicOnly = false } = {}) {
  const internalFilter = publicOnly ? 'AND c.is_internal = 0' : '';
  const rows = db
    .prepare(
      `SELECT
         c.id,
         c.incident_id AS incidentId,
         c.author_id AS authorId,
         u.full_name AS authorName,
         u.role AS authorRole,
         u.job_title AS authorJobTitle,
         c.body,
         c.is_internal AS isInternal,
         c.created_at AS createdAt
       FROM incident_comments c
       INNER JOIN users u ON u.id = c.author_id
       WHERE c.incident_id = ? ${internalFilter}
       ORDER BY c.created_at ASC, c.id ASC`
    )
    .all(incidentId);

  return rows.map((row) => ({
    ...row,
    isInternal: Boolean(row.isInternal),
  }));
}

export function insertComment(db, { incidentId, authorId, body, isInternal, createdAt }) {
  const result = db
    .prepare(
      `INSERT INTO incident_comments (incident_id, author_id, body, is_internal, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(incidentId, authorId, body, isInternal ? 1 : 0, createdAt);

  const created = db
    .prepare(
      `SELECT
         c.id,
         c.incident_id AS incidentId,
         c.author_id AS authorId,
         u.full_name AS authorName,
         u.role AS authorRole,
         u.job_title AS authorJobTitle,
         c.body,
         c.is_internal AS isInternal,
         c.created_at AS createdAt
       FROM incident_comments c
       INNER JOIN users u ON u.id = c.author_id
       WHERE c.id = ?`
    )
    .get(result.lastInsertRowid);

  return {
    ...created,
    isInternal: Boolean(created.isInternal),
  };
}

export function listAuditLogsByIncidentId(db, incidentId, { excludeInternal = false } = {}) {
  const internalFilter = excludeInternal
    ? "AND NOT (l.action = 'commented' AND l.new_value = 'Internal work note added') AND l.action NOT IN ('kb_linked', 'kb_unlinked', 'triage_updated', 'diagnostic_started', 'diagnostic_updated', 'diagnostic_step_updated', 'escalated')"
    : '';
  return db
    .prepare(
      `SELECT
         l.id,
         l.incident_id AS incidentId,
         l.actor_id AS actorId,
         u.full_name AS actorName,
         u.role AS actorRole,
         l.action,
         l.field_name AS fieldName,
         l.old_value AS oldValue,
         l.new_value AS newValue,
         l.created_at AS createdAt
       FROM incident_audit_logs l
       INNER JOIN users u ON u.id = l.actor_id
       WHERE l.incident_id = ? ${internalFilter}
       ORDER BY l.created_at DESC, l.id DESC`
    )
    .all(incidentId);
}

export function insertAuditLog(
  db,
  { incidentId, actorId, action, fieldName = null, oldValue = null, newValue = null, createdAt }
) {
  const result = db
    .prepare(
      `INSERT INTO incident_audit_logs (
         incident_id, actor_id, action, field_name, old_value, new_value, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(incidentId, actorId, action, fieldName, oldValue, newValue, createdAt);

  return Number(result.lastInsertRowid);
}
