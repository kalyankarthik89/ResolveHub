import {
  ALLOWED_STATUS_TRANSITIONS,
  SLA_HOURS_BY_PRIORITY,
} from '../constants/incident.constants.js';
import { AppError, badRequest, forbidden, notFound } from '../errors/AppError.js';
import {
  archiveIncidentRecord,
  findIncidentById,
  getNextTicketNumber,
  insertAuditLog,
  insertComment,
  insertIncident,
  listAuditLogsByIncidentId,
  listCommentsByIncidentId,
  listIncidents,
  updateIncidentFields,
} from '../repositories/incident.repository.js';
import { findUserById } from '../repositories/user.repository.js';
import {
  parsePositiveInt,
  validateCreateCommentPayload,
  validateCreateIncidentPayload,
  validateListIncidentsQuery,
  validateUpdateIncidentPayload,
} from '../validators/incident.validator.js';

function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function addHoursIso(baseIso, hours) {
  const baseMs = Date.parse(baseIso);
  return new Date(baseMs + hours * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function assertNoSpoofedField(rawBody, fieldName, authenticatedUserId) {
  if (!rawBody || typeof rawBody !== 'object') return;
  const rawVal = rawBody[fieldName];
  if (rawVal === undefined || rawVal === null || rawVal === '') return;
  const parsed = Number(rawVal);
  if (!Number.isInteger(parsed) || parsed !== authenticatedUserId) {
    throw forbidden(
      `Cannot spoof ${fieldName}; actor identity is derived from your authenticated session.`,
      'IDENTITY_SPOOFING_REJECTED'
    );
  }
}

function resolveSupportAssignee(db, assigneeId) {
  if (assigneeId === null || assigneeId === undefined) {
    return null;
  }

  const user = findUserById(db, assigneeId);
  if (!user) {
    throw badRequest(`Assignee user #${assigneeId} does not exist.`, [
      { field: 'assigneeId', message: 'User not found' },
    ]);
  }
  if (!user.isActive) {
    throw badRequest(`Assignee "${user.fullName}" is inactive.`, [
      { field: 'assigneeId', message: 'Assignee must be active' },
    ]);
  }
  if (user.role !== 'agent' && user.role !== 'admin') {
    throw badRequest(
      `User "${user.fullName}" has role "${user.role}" and cannot be assigned incidents.`,
      [{ field: 'assigneeId', message: 'Assignee must be a support agent or admin' }]
    );
  }
  return user;
}

function sanitizeAuditLogsForRole(logs, role) {
  if (role !== 'requester') return logs;
  return logs.map(({ id, incidentId, action, fieldName, oldValue, newValue, createdAt }) => ({
    id,
    incidentId,
    action,
    fieldName,
    oldValue,
    newValue,
    createdAt,
  }));
}

export function getIncidentsList(db, actor, rawQuery) {
  const filters = validateListIncidentsQuery(rawQuery);

  if (actor.role !== 'admin' && filters.includeArchived) {
    throw forbidden('Only administrators can view archived incidents.');
  }

  const scopedFilters = {
    ...filters,
    requesterId: actor.role === 'requester' ? actor.id : undefined,
    publicCommentCountOnly: actor.role === 'requester',
  };

  const { items, total } = listIncidents(db, scopedFilters);
  const totalPages = Math.max(1, Math.ceil(total / filters.limit));

  return {
    data: items,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
    },
  };
}

export function getIncidentDetails(db, actor, rawId, rawQuery = {}) {
  const id = parsePositiveInt(rawId, 'id');
  const includeArchived = rawQuery.includeArchived === 'true';

  if (includeArchived && actor.role !== 'admin') {
    throw forbidden('Only administrators can retrieve archived incidents.');
  }

  const incident = findIncidentById(db, id, { includeArchived });
  if (!incident) {
    throw notFound(`Incident #${id} was not found.`, 'INCIDENT_NOT_FOUND');
  }

  if (actor.role === 'requester' && incident.requesterId !== actor.id) {
    throw forbidden('You do not have permission to view this incident.');
  }

  const isRequester = actor.role === 'requester';
  const comments = listCommentsByIncidentId(db, id, { publicOnly: isRequester });
  const rawAuditLogs = listAuditLogsByIncidentId(db, id, { excludeInternal: isRequester });

  return {
    ...incident,
    comments,
    auditLogs: sanitizeAuditLogsForRole(rawAuditLogs, actor.role),
  };
}

export function createNewIncident(db, actor, rawBody) {
  assertNoSpoofedField(rawBody, 'requesterId', actor.id);
  assertNoSpoofedField(rawBody, 'actorId', actor.id);

  const payload = validateCreateIncidentPayload(rawBody);

  if (actor.role === 'requester' && payload.assigneeId !== null && payload.assigneeId !== undefined) {
    throw forbidden('Requesters cannot assign incidents directly.');
  }

  const runCreate = db.transaction(() => {
    const assignee = resolveSupportAssignee(db, payload.assigneeId);

    const timestamp = nowIso();
    const ticketNumber = getNextTicketNumber(db);
    const slaDueAt = addHoursIso(timestamp, SLA_HOURS_BY_PRIORITY[payload.priority]);

    const incidentId = insertIncident(db, {
      ticketNumber,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      priority: payload.priority,
      impact: payload.impact,
      urgency: payload.urgency,
      status: 'open',
      requesterId: actor.id,
      assigneeId: assignee ? assignee.id : null,
      isDemo: 0,
      isSimulated: 0,
      m365Platform: payload.m365Platform,
      slaDueAt,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    insertAuditLog(db, {
      incidentId,
      actorId: actor.id,
      action: 'created',
      fieldName: 'status',
      oldValue: null,
      newValue: 'open',
      createdAt: timestamp,
    });

    if (assignee) {
      insertAuditLog(db, {
        incidentId,
        actorId: actor.id,
        action: 'assigned',
        fieldName: 'assignee_id',
        oldValue: 'Unassigned',
        newValue: assignee.fullName,
        createdAt: timestamp,
      });
    }

    return getIncidentDetails(db, actor, incidentId);
  });

  return runCreate();
}

export function updateExistingIncident(db, actor, rawId, rawBody) {
  if (actor.role === 'requester') {
    throw forbidden('Requesters cannot update incident workflows or assignments.');
  }

  assertNoSpoofedField(rawBody, 'actorId', actor.id);
  const id = parsePositiveInt(rawId, 'id');
  const payload = validateUpdateIncidentPayload(rawBody);

  const runUpdate = db.transaction(() => {
    const existing = findIncidentById(db, id);
    if (!existing) {
      throw notFound(`Incident #${id} was not found.`, 'INCIDENT_NOT_FOUND');
    }

    if (actor.role === 'agent') {
      const isAssignedToAgent = existing.assigneeId === actor.id;
      const isClaimingUnassigned =
        existing.assigneeId === null && payload.assigneeId === actor.id;

      if (!isAssignedToAgent && !isClaimingUnassigned) {
        throw forbidden(
          'Support agents can only manage incidents assigned to them or claim unassigned incidents.'
        );
      }
    }

    const timestamp = nowIso();
    const updates = {};
    const auditEntries = [];

    if (payload.status !== undefined && payload.status !== existing.status) {
      const allowedNext = ALLOWED_STATUS_TRANSITIONS[existing.status] || [];
      if (!allowedNext.includes(payload.status)) {
        throw new AppError(
          422,
          'INVALID_STATUS_TRANSITION',
          `Cannot transition incident status from "${existing.status}" to "${payload.status}". Allowed transitions: ${allowedNext.join(', ')}.`,
          [{ field: 'status', message: `Invalid transition from ${existing.status}` }]
        );
      }

      updates.status = payload.status;
      auditEntries.push({
        action: 'status_changed',
        fieldName: 'status',
        oldValue: existing.status,
        newValue: payload.status,
      });

      if (payload.status === 'resolved') {
        updates.resolvedAt = existing.resolvedAt || timestamp;
        updates.closedAt = null;
      } else if (payload.status === 'closed') {
        updates.resolvedAt = existing.resolvedAt || timestamp;
        updates.closedAt = timestamp;
      } else if (existing.status === 'resolved' || existing.status === 'closed') {
        updates.resolvedAt = null;
        updates.closedAt = null;
      }
    }

    if (payload.priority !== undefined && payload.priority !== existing.priority) {
      updates.priority = payload.priority;
      updates.slaDueAt = addHoursIso(existing.createdAt, SLA_HOURS_BY_PRIORITY[payload.priority]);
      auditEntries.push({
        action: 'priority_changed',
        fieldName: 'priority',
        oldValue: existing.priority,
        newValue: payload.priority,
      });
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'assigneeId')) {
      const nextAssignee = resolveSupportAssignee(db, payload.assigneeId);
      const nextAssigneeId = nextAssignee ? nextAssignee.id : null;

      if (nextAssigneeId !== existing.assigneeId) {
        updates.assigneeId = nextAssigneeId;
        auditEntries.push({
          action: nextAssignee ? 'assigned' : 'unassigned',
          fieldName: 'assignee_id',
          oldValue: existing.assigneeName || 'Unassigned',
          newValue: nextAssignee ? nextAssignee.fullName : 'Unassigned',
        });
      }
    }

    for (const field of ['title', 'description', 'category', 'impact', 'urgency', 'm365Platform']) {
      if (payload[field] !== undefined && payload[field] !== existing[field]) {
        updates[field] = payload[field];
        auditEntries.push({
          action: 'updated',
          fieldName: field,
          oldValue: existing[field],
          newValue: payload[field],
        });
      }
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = timestamp;
      updateIncidentFields(db, id, updates);

      for (const entry of auditEntries) {
        insertAuditLog(db, {
          incidentId: id,
          actorId: actor.id,
          action: entry.action,
          fieldName: entry.fieldName,
          oldValue: entry.oldValue,
          newValue: entry.newValue,
          createdAt: timestamp,
        });
      }
    }

    return getIncidentDetails(db, actor, id);
  });

  return runUpdate();
}

export function archiveExistingIncident(db, actor, rawId, rawBody = {}) {
  if (actor.role !== 'admin') {
    throw forbidden('Only administrators can archive incidents.');
  }

  assertNoSpoofedField(rawBody, 'actorId', actor.id);
  const id = parsePositiveInt(rawId, 'id');

  const runArchive = db.transaction(() => {
    const existing = findIncidentById(db, id);
    if (!existing) {
      throw notFound(`Incident #${id} was not found.`, 'INCIDENT_NOT_FOUND');
    }

    const timestamp = nowIso();
    const changes = archiveIncidentRecord(db, id, timestamp);
    if (changes === 0) {
      throw notFound(`Incident #${id} was not found.`, 'INCIDENT_NOT_FOUND');
    }

    insertAuditLog(db, {
      incidentId: id,
      actorId: actor.id,
      action: 'archived',
      fieldName: 'archived_at',
      oldValue: null,
      newValue: timestamp,
      createdAt: timestamp,
    });

    return {
      id: existing.id,
      ticketNumber: existing.ticketNumber,
      archived: true,
      archivedAt: timestamp,
    };
  });

  return runArchive();
}

export function getIncidentComments(db, actor, rawId) {
  const id = parsePositiveInt(rawId, 'id');
  const existing = findIncidentById(db, id);
  if (!existing) {
    throw notFound(`Incident #${id} was not found.`, 'INCIDENT_NOT_FOUND');
  }

  if (actor.role === 'requester' && existing.requesterId !== actor.id) {
    throw forbidden('You do not have permission to view comments for this incident.');
  }

  return listCommentsByIncidentId(db, id, { publicOnly: actor.role === 'requester' });
}

export function addIncidentComment(db, actor, rawId, rawBody) {
  assertNoSpoofedField(rawBody, 'authorId', actor.id);
  const id = parsePositiveInt(rawId, 'id');
  const payload = validateCreateCommentPayload(rawBody);

  if (actor.role === 'requester' && payload.isInternal) {
    throw forbidden('Requesters cannot create internal work notes.');
  }

  const runComment = db.transaction(() => {
    const existing = findIncidentById(db, id);
    if (!existing) {
      throw notFound(`Incident #${id} was not found.`, 'INCIDENT_NOT_FOUND');
    }

    if (actor.role === 'requester' && existing.requesterId !== actor.id) {
      throw forbidden('You can only comment on your own incidents.');
    }

    const timestamp = nowIso();

    const comment = insertComment(db, {
      incidentId: id,
      authorId: actor.id,
      body: payload.body,
      isInternal: payload.isInternal,
      createdAt: timestamp,
    });

    updateIncidentFields(db, id, { updatedAt: timestamp });

    insertAuditLog(db, {
      incidentId: id,
      actorId: actor.id,
      action: 'commented',
      fieldName: 'comment',
      oldValue: null,
      newValue: payload.isInternal ? 'Internal work note added' : 'Public comment added',
      createdAt: timestamp,
    });

    return comment;
  });

  return runComment();
}

export function getIncidentAuditLogs(db, actor, rawId) {
  const id = parsePositiveInt(rawId, 'id');
  const existing = findIncidentById(db, id);
  if (!existing) {
    throw notFound(`Incident #${id} was not found.`, 'INCIDENT_NOT_FOUND');
  }

  if (actor.role === 'requester' && existing.requesterId !== actor.id) {
    throw forbidden('You do not have permission to view audit logs for this incident.');
  }

  const isRequester = actor.role === 'requester';
  const logs = listAuditLogsByIncidentId(db, id, { excludeInternal: isRequester });
  return sanitizeAuditLogsForRole(logs, actor.role);
}
