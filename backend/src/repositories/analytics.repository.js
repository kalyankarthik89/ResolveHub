import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
} from '../constants/incident.constants.js';

function buildIncidentWhere({ requesterId, startAt, endAt }, alias = 'i') {
  const conditions = [`${alias}.archived_at IS NULL`];
  const params = [];

  if (typeof requesterId === 'number') {
    conditions.push(`${alias}.requester_id = ?`);
    params.push(requesterId);
  }

  if (startAt) {
    conditions.push(`${alias}.created_at >= ?`);
    params.push(startAt);
  }

  if (endAt) {
    conditions.push(`${alias}.created_at <= ?`);
    params.push(endAt);
  }

  return {
    whereSql: `WHERE ${conditions.join(' AND ')}`,
    params,
  };
}

function roundToOneDecimal(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  return Math.round(Number(value) * 10) / 10;
}

export function querySummaryMetrics(
  db,
  { requesterId, assigneeFocusId, startAt, endAt, nowIso, approachingCutoffIso }
) {
  const { whereSql, params } = buildIncidentWhere({ requesterId, startAt, endAt }, 'i');

  const row = db
    .prepare(
      `SELECT
         COUNT(*) AS totalActive,
         COALESCE(SUM(CASE WHEN i.status = 'open' THEN 1 ELSE 0 END), 0) AS openCount,
         COALESCE(SUM(CASE WHEN i.status = 'in_progress' THEN 1 ELSE 0 END), 0) AS inProgressCount,
         COALESCE(SUM(CASE WHEN i.status = 'resolved' THEN 1 ELSE 0 END), 0) AS resolvedCount,
         COALESCE(SUM(CASE WHEN i.status = 'closed' THEN 1 ELSE 0 END), 0) AS closedCount,
         COALESCE(SUM(CASE WHEN i.priority = 'critical' AND i.status IN ('open', 'in_progress') THEN 1 ELSE 0 END), 0) AS criticalUnresolvedCount,
         COALESCE(SUM(CASE WHEN i.assignee_id IS NULL AND i.status IN ('open', 'in_progress') THEN 1 ELSE 0 END), 0) AS unassignedCount,
         COALESCE(SUM(CASE WHEN i.status IN ('open', 'in_progress') AND i.sla_due_at IS NOT NULL AND i.sla_due_at < ? THEN 1 ELSE 0 END), 0) AS overdueUnresolvedCount,
         COALESCE(SUM(CASE WHEN i.status IN ('open', 'in_progress') AND i.sla_due_at IS NOT NULL AND i.sla_due_at >= ? AND i.sla_due_at <= ? THEN 1 ELSE 0 END), 0) AS approachingSlaCount,
         COALESCE(SUM(CASE WHEN i.status IN ('resolved', 'closed') AND i.sla_due_at IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) <= i.sla_due_at THEN 1 ELSE 0 END), 0) AS resolvedOnTimeCount,
         COALESCE(SUM(CASE WHEN i.status IN ('resolved', 'closed') AND i.sla_due_at IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) > i.sla_due_at THEN 1 ELSE 0 END), 0) AS resolvedLateCount,
         AVG(
           CASE
             WHEN i.status IN ('resolved', 'closed') AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL
             THEN (julianday(COALESCE(i.resolved_at, i.closed_at)) - julianday(i.created_at)) * 24.0
             ELSE NULL
           END
         ) AS avgResolutionHours,
         COALESCE(SUM(CASE WHEN i.is_demo = 1 THEN 1 ELSE 0 END), 0) AS demoRecordCount,
         COALESCE(SUM(CASE WHEN i.is_demo = 0 THEN 1 ELSE 0 END), 0) AS liveRecordCount
       FROM incidents i
       ${whereSql}`
    )
    .get(nowIso, nowIso, approachingCutoffIso, ...params);

  let myAssignedActiveCount = null;
  if (typeof assigneeFocusId === 'number') {
    const myRow = db
      .prepare(
        `SELECT COUNT(*) AS count
         FROM incidents i
         ${whereSql} AND i.assignee_id = ? AND i.status IN ('open', 'in_progress')`
      )
      .get(...params, assigneeFocusId);
    myAssignedActiveCount = myRow.count;
  }

  const slaDenominator = row.resolvedOnTimeCount + row.resolvedLateCount;
  const slaComplianceRate =
    slaDenominator > 0 ? roundToOneDecimal((row.resolvedOnTimeCount / slaDenominator) * 100) : null;

  return {
    totalActive: row.totalActive,
    openCount: row.openCount,
    inProgressCount: row.inProgressCount,
    unresolvedCount: row.openCount + row.inProgressCount,
    resolvedCount: row.resolvedCount,
    closedCount: row.closedCount,
    resolvedAndClosedCount: row.resolvedCount + row.closedCount,
    criticalUnresolvedCount: row.criticalUnresolvedCount,
    unassignedCount: typeof requesterId === 'number' ? null : row.unassignedCount,
    myAssignedActiveCount,
    overdueUnresolvedCount: row.overdueUnresolvedCount,
    approachingSlaCount: row.approachingSlaCount,
    resolvedOnTimeCount: row.resolvedOnTimeCount,
    resolvedLateCount: row.resolvedLateCount,
    slaComplianceRate,
    avgResolutionHours: roundToOneDecimal(row.avgResolutionHours),
    demoRecordCount: row.demoRecordCount,
    liveRecordCount: row.liveRecordCount,
  };
}

export function queryPriorityDistribution(db, { requesterId, startAt, endAt }) {
  const { whereSql, params } = buildIncidentWhere({ requesterId, startAt, endAt }, 'i');
  const rows = db
    .prepare(
      `SELECT i.priority AS priority, COUNT(*) AS count
       FROM incidents i
       ${whereSql}
       GROUP BY i.priority`
    )
    .all(...params);

  const countMap = new Map(rows.map((r) => [r.priority, r.count]));
  return INCIDENT_PRIORITIES.map((priority) => ({
    priority,
    count: countMap.get(priority) ?? 0,
  }));
}

export function queryCategoryDistribution(db, { requesterId, startAt, endAt }) {
  const { whereSql, params } = buildIncidentWhere({ requesterId, startAt, endAt }, 'i');
  const rows = db
    .prepare(
      `SELECT i.category AS category, COUNT(*) AS count
       FROM incidents i
       ${whereSql}
       GROUP BY i.category
       ORDER BY count DESC, i.category ASC`
    )
    .all(...params);

  const countMap = new Map(rows.map((r) => [r.category, r.count]));
  return INCIDENT_CATEGORIES.map((category) => ({
    category,
    count: countMap.get(category) ?? 0,
  })).filter((entry) => entry.count > 0 || rows.length === 0);
}

export function queryStatusDistribution(db, { requesterId, startAt, endAt }) {
  const { whereSql, params } = buildIncidentWhere({ requesterId, startAt, endAt }, 'i');
  const rows = db
    .prepare(
      `SELECT i.status AS status, COUNT(*) AS count
       FROM incidents i
       ${whereSql}
       GROUP BY i.status`
    )
    .all(...params);

  const countMap = new Map(rows.map((r) => [r.status, r.count]));
  return INCIDENT_STATUSES.map((status) => ({
    status,
    count: countMap.get(status) ?? 0,
  }));
}

export function queryIncidentTrends(db, { requesterId, startAt, endAt, granularity = 'day' }) {
  const bucketExprCreated =
    granularity === 'week'
      ? "strftime('%Y-W%W', i.created_at)"
      : 'substr(i.created_at, 1, 10)';
  const bucketExprResolved =
    granularity === 'week'
      ? "strftime('%Y-W%W', COALESCE(i.resolved_at, i.closed_at))"
      : 'substr(COALESCE(i.resolved_at, i.closed_at), 1, 10)';

  const createdScope = buildIncidentWhere({ requesterId, startAt, endAt }, 'i');
  const createdRows = db
    .prepare(
      `SELECT ${bucketExprCreated} AS period, COUNT(*) AS count
       FROM incidents i
       ${createdScope.whereSql}
       GROUP BY period
       ORDER BY period ASC`
    )
    .all(...createdScope.params);

  const resolvedConditions = [
    'i.archived_at IS NULL',
    "i.status IN ('resolved', 'closed')",
    'COALESCE(i.resolved_at, i.closed_at) IS NOT NULL',
  ];
  const resolvedParams = [];

  if (typeof requesterId === 'number') {
    resolvedConditions.push('i.requester_id = ?');
    resolvedParams.push(requesterId);
  }
  if (startAt) {
    resolvedConditions.push('COALESCE(i.resolved_at, i.closed_at) >= ?');
    resolvedParams.push(startAt);
  }
  if (endAt) {
    resolvedConditions.push('COALESCE(i.resolved_at, i.closed_at) <= ?');
    resolvedParams.push(endAt);
  }

  const resolvedRows = db
    .prepare(
      `SELECT ${bucketExprResolved} AS period, COUNT(*) AS count
       FROM incidents i
       WHERE ${resolvedConditions.join(' AND ')}
       GROUP BY period
       ORDER BY period ASC`
    )
    .all(...resolvedParams);

  const merged = new Map();
  for (const row of createdRows) {
    merged.set(row.period, { period: row.period, created: row.count, resolved: 0 });
  }
  for (const row of resolvedRows) {
    const existing = merged.get(row.period) || { period: row.period, created: 0, resolved: 0 };
    existing.resolved = row.count;
    merged.set(row.period, existing);
  }

  return Array.from(merged.values()).sort((a, b) => a.period.localeCompare(b.period));
}

export function querySlaByPriority(db, { startAt, endAt, nowIso }) {
  const { whereSql, params } = buildIncidentWhere({ startAt, endAt }, 'i');
  const rows = db
    .prepare(
      `SELECT
         i.priority AS priority,
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN i.status IN ('resolved', 'closed') THEN 1 ELSE 0 END), 0) AS resolvedCount,
         COALESCE(SUM(CASE WHEN i.status IN ('resolved', 'closed') AND i.sla_due_at IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) <= i.sla_due_at THEN 1 ELSE 0 END), 0) AS onTimeCount,
         COALESCE(SUM(CASE WHEN i.status IN ('resolved', 'closed') AND i.sla_due_at IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL AND COALESCE(i.resolved_at, i.closed_at) > i.sla_due_at THEN 1 ELSE 0 END), 0) AS lateCount,
         COALESCE(SUM(CASE WHEN i.status IN ('open', 'in_progress') AND i.sla_due_at IS NOT NULL AND i.sla_due_at < ? THEN 1 ELSE 0 END), 0) AS overdueUnresolvedCount,
         AVG(
           CASE
             WHEN i.status IN ('resolved', 'closed') AND COALESCE(i.resolved_at, i.closed_at) IS NOT NULL
             THEN (julianday(COALESCE(i.resolved_at, i.closed_at)) - julianday(i.created_at)) * 24.0
             ELSE NULL
           END
         ) AS avgResolutionHours
       FROM incidents i
       ${whereSql}
       GROUP BY i.priority`
    )
    .all(nowIso, ...params);

  const byPriorityMap = new Map(rows.map((r) => [r.priority, r]));
  return INCIDENT_PRIORITIES.map((priority) => {
    const r = byPriorityMap.get(priority);
    if (!r) {
      return {
        priority,
        total: 0,
        resolvedCount: 0,
        onTimeCount: 0,
        lateCount: 0,
        overdueUnresolvedCount: 0,
        complianceRate: null,
        avgResolutionHours: null,
      };
    }
    const denom = r.onTimeCount + r.lateCount;
    return {
      priority,
      total: r.total,
      resolvedCount: r.resolvedCount,
      onTimeCount: r.onTimeCount,
      lateCount: r.lateCount,
      overdueUnresolvedCount: r.overdueUnresolvedCount,
      complianceRate: denom > 0 ? roundToOneDecimal((r.onTimeCount / denom) * 100) : null,
      avgResolutionHours: roundToOneDecimal(r.avgResolutionHours),
    };
  });
}

export function queryAttentionQueue(db, { requesterId, startAt, endAt, nowIso, limit = 6 }) {
  const conditions = [
    'i.archived_at IS NULL',
    "i.status IN ('open', 'in_progress')",
    "(i.priority = 'critical' OR (i.sla_due_at IS NOT NULL AND i.sla_due_at < ?))",
  ];
  const params = [nowIso];

  if (typeof requesterId === 'number') {
    conditions.push('i.requester_id = ?');
    params.push(requesterId);
  }
  if (startAt) {
    conditions.push('i.created_at >= ?');
    params.push(startAt);
  }
  if (endAt) {
    conditions.push('i.created_at <= ?');
    params.push(endAt);
  }

  return db
    .prepare(
      `SELECT
         i.id,
         i.ticket_number AS ticketNumber,
         i.title,
         i.priority,
         i.status,
         i.category,
         i.sla_due_at AS slaDueAt,
         i.created_at AS createdAt,
         assignee.full_name AS assigneeName,
         CASE WHEN i.sla_due_at IS NOT NULL AND i.sla_due_at < ? THEN 1 ELSE 0 END AS isOverdue
       FROM incidents i
       LEFT JOIN users assignee ON assignee.id = i.assignee_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY isOverdue DESC, CASE i.priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END ASC, i.sla_due_at ASC
       LIMIT ?`
    )
    .all(nowIso, ...params, limit)
    .map((row) => ({
      ...row,
      isOverdue: Boolean(row.isOverdue),
    }));
}

export function queryRecentActivity(db, { requesterId, limit = 8 }) {
  const isRequester = typeof requesterId === 'number';
  const conditions = ['i.archived_at IS NULL'];
  const params = [];

  if (isRequester) {
    conditions.push('i.requester_id = ?');
    params.push(requesterId);
    conditions.push("NOT (l.action = 'commented' AND l.new_value = 'Internal work note added') AND l.action NOT IN ('kb_linked', 'kb_unlinked', 'triage_updated', 'diagnostic_started', 'diagnostic_updated', 'diagnostic_step_updated', 'escalated')");
  }

  const rows = db
    .prepare(
      `SELECT
         l.id,
         l.incident_id AS incidentId,
         i.ticket_number AS ticketNumber,
         i.title AS incidentTitle,
         u.full_name AS actorName,
         u.role AS actorRole,
         l.action,
         l.field_name AS fieldName,
         l.old_value AS oldValue,
         l.new_value AS newValue,
         l.created_at AS createdAt
       FROM incident_audit_logs l
       INNER JOIN incidents i ON i.id = l.incident_id
       INNER JOIN users u ON u.id = l.actor_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ?`
    )
    .all(...params, limit);

  if (!isRequester) return rows;

  return rows.map(({ actorRole: _omitted, ...rest }) => rest);
}

export function queryTeamWorkload(db, { startAt, endAt, nowIso }) {
  const dateFilters = [];
  const params = [];

  if (startAt) {
    dateFilters.push('i.created_at >= ?');
    params.push(startAt);
  }
  if (endAt) {
    dateFilters.push('i.created_at <= ?');
    params.push(endAt);
  }

  const joinDateClause = dateFilters.length > 0 ? `AND ${dateFilters.join(' AND ')}` : '';

  const agents = db
    .prepare(
      `SELECT
         u.id AS userId,
         u.full_name AS fullName,
         u.role AS role,
         u.department AS department,
         COALESCE(SUM(CASE WHEN i.id IS NOT NULL AND i.status IN ('open', 'in_progress') THEN 1 ELSE 0 END), 0) AS activeAssignedCount,
         COALESCE(SUM(CASE WHEN i.id IS NOT NULL AND i.status IN ('resolved', 'closed') THEN 1 ELSE 0 END), 0) AS resolvedAssignedCount,
         COALESCE(SUM(CASE WHEN i.id IS NOT NULL AND i.status IN ('open', 'in_progress') AND i.sla_due_at IS NOT NULL AND i.sla_due_at < ? THEN 1 ELSE 0 END), 0) AS overdueAssignedCount,
         COUNT(i.id) AS totalAssignedCount
       FROM users u
       LEFT JOIN incidents i
         ON i.assignee_id = u.id
        AND i.archived_at IS NULL
        ${joinDateClause}
       WHERE u.is_active = 1 AND u.role IN ('admin', 'agent')
       GROUP BY u.id
       ORDER BY activeAssignedCount DESC, totalAssignedCount DESC, u.full_name ASC`
    )
    .all(nowIso, ...params);

  const unassignedRow = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN i.status IN ('open', 'in_progress') THEN 1 ELSE 0 END), 0) AS unassignedActiveCount,
         COALESCE(SUM(CASE WHEN i.status IN ('open', 'in_progress') AND i.priority = 'critical' THEN 1 ELSE 0 END), 0) AS unassignedCriticalCount
       FROM incidents i
       WHERE i.archived_at IS NULL
         AND i.assignee_id IS NULL
         ${dateFilters.length > 0 ? `AND ${dateFilters.join(' AND ')}` : ''}`
    )
    .get(...params);

  return {
    agents,
    unassignedActiveCount: unassignedRow.unassignedActiveCount,
    unassignedCriticalCount: unassignedRow.unassignedCriticalCount,
  };
}
