import {
  ALLOWED_STATUS_TRANSITIONS,
  PRIORITY_MATRIX,
  SLA_HOURS_BY_PRIORITY,
} from '../constants/incident.constants.js';
import { AppError, badRequest, conflict, forbidden, notFound } from '../errors/AppError.js';
import { findKbArticleByCode, findKbArticleById } from '../repositories/kb.repository.js';
import {
  findIncidentById,
  insertAuditLog,
  updateIncidentFields,
} from '../repositories/incident.repository.js';
import { queryM365SupportAnalytics } from '../repositories/m365Analytics.repository.js';
import {
  deleteIncidentKbLink,
  findDiagnosticSession,
  findDiagnosticSessionByArticleCode,
  findDiagnosticStep,
  findIncidentKbLink,
  findResolutionByIncidentId,
  findTriageByIncidentId,
  insertDiagnosticSessionWithSteps,
  insertEscalationRecord,
  insertIncidentKbLink,
  listDiagnosticSessionsByIncidentId,
  listEscalationsByIncidentId,
  listIncidentKbLinks,
  listM365Scenarios,
  updateDiagnosticSessionRecord,
  updateDiagnosticStepRecord,
  upsertIncidentTriage,
  upsertResolutionRecord,
} from '../repositories/m365Lab.repository.js';
import { findUserById } from '../repositories/user.repository.js';
import { validateAnalyticsQuery } from '../validators/analytics.validator.js';
import { parsePositiveInt } from '../validators/incident.validator.js';
import { parseKbArticleIdentifier } from '../validators/kb.validator.js';
import {
  validateEscalationPayload,
  validateLinkKbPayload,
  validateRecommendationsQuery,
  validateResolutionPayload,
  validateStartDiagnosticPayload,
  validateTriagePayload,
  validateUpdateDiagnosticSessionPayload,
  validateUpdateDiagnosticStepPayload,
} from '../validators/m365Lab.validator.js';
import { recommendKbArticles } from './kbRecommendation.service.js';

function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function addHoursIso(baseIso, hours) {
  const baseMs = Date.parse(baseIso);
  return new Date(baseMs + hours * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function assertNoSpoofedActorFields(rawBody, actorId) {
  if (!rawBody || typeof rawBody !== 'object') return;
  for (const field of [
    'actorId',
    'linkedByUserId',
    'updatedByUserId',
    'startedByUserId',
    'escalatedByUserId',
    'recordedByUserId',
  ]) {
    const rawVal = rawBody[field];
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;
    const parsed = Number(rawVal);
    if (!Number.isInteger(parsed) || parsed !== actorId) {
      throw forbidden(
        `Cannot spoof ${field}; actor identity is derived from your authenticated session.`,
        'IDENTITY_SPOOFING_REJECTED'
      );
    }
  }
}

function requireIncidentForRead(db, actor, rawIncidentId) {
  const incidentId = parsePositiveInt(rawIncidentId, 'id');
  const incident = findIncidentById(db, incidentId);
  if (!incident) {
    throw notFound(`Incident #${incidentId} was not found.`, 'INCIDENT_NOT_FOUND');
  }
  if (actor.role === 'requester' && incident.requesterId !== actor.id) {
    throw forbidden('You do not have permission to view this incident.');
  }
  return incident;
}

function requireStaffIncidentAccess(db, actor, rawIncidentId) {
  if (actor.role === 'requester') {
    throw forbidden('Only support agents and administrators can perform troubleshooting actions.');
  }
  const incidentId = parsePositiveInt(rawIncidentId, 'id');
  const incident = findIncidentById(db, incidentId);
  if (!incident) {
    throw notFound(`Incident #${incidentId} was not found.`, 'INCIDENT_NOT_FOUND');
  }
  if (
    actor.role === 'agent' &&
    incident.assigneeId !== actor.id
  ) {
    throw forbidden(
      'Support agents can only manage incidents assigned to them. Claim the incident before troubleshooting.'
    );
  }
  return incident;
}

function resolveKbArticle(db, articleRef) {
  const article =
    articleRef.type === 'id'
      ? findKbArticleById(db, articleRef.value)
      : findKbArticleByCode(db, articleRef.value);
  if (!article) {
    throw badRequest(`Knowledge base article "${articleRef.value}" does not exist.`, [
      { field: 'kbArticleId', message: 'Knowledge base article not found' },
    ]);
  }
  return article;
}

function resolveSupportAssignee(db, assigneeId) {
  if (assigneeId === null || assigneeId === undefined) return null;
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
    throw badRequest(`User "${user.fullName}" cannot be assigned incidents.`, [
      { field: 'assigneeId', message: 'Assignee must be a support agent or admin' },
    ]);
  }
  return user;
}

export function getKbRecommendations(db, actor, rawQuery) {
  const query = validateRecommendationsQuery(rawQuery);
  let title = query.title;
  let description = query.description;
  let category = query.category;
  let platform = query.platform;

  if (query.incidentId !== undefined) {
    const incident = requireIncidentForRead(db, actor, query.incidentId);
    const triage = findTriageByIncidentId(db, incident.id);
    title = title || incident.title;
    description = description || incident.description;
    category = category || incident.category;
    platform =
      platform ||
      incident.m365Platform ||
      (triage && triage.affectedPlatform !== 'Other' ? triage.affectedPlatform : undefined);
  }

  return recommendKbArticles(db, {
    platform,
    category,
    title,
    description,
    requesterOnly: actor.role === 'requester',
  });
}

export function getIncidentKbLinks(db, actor, rawIncidentId) {
  const incident = requireIncidentForRead(db, actor, rawIncidentId);
  return listIncidentKbLinks(db, incident.id, {
    requesterOnly: actor.role === 'requester',
  });
}

export function linkKbArticleToIncident(db, actor, rawIncidentId, rawBody) {
  assertNoSpoofedActorFields(rawBody, actor.id);
  const incident = requireStaffIncidentAccess(db, actor, rawIncidentId);
  const payload = validateLinkKbPayload(rawBody);
  const article = resolveKbArticle(db, payload.articleRef);

  const existing = findIncidentKbLink(db, incident.id, article.id);
  if (existing) {
    throw conflict(
      `Runbook ${article.articleCode} is already linked to incident ${incident.ticketNumber}.`,
      'KB_LINK_EXISTS'
    );
  }

  const run = db.transaction(() => {
    const timestamp = nowIso();
    insertIncidentKbLink(db, {
      incidentId: incident.id,
      kbArticleId: article.id,
      linkedByUserId: actor.id,
      linkSource: payload.linkSource,
      matchReason: payload.matchReason,
      createdAt: timestamp,
    });

    insertAuditLog(db, {
      incidentId: incident.id,
      actorId: actor.id,
      action: 'kb_linked',
      fieldName: 'kb_article',
      oldValue: null,
      newValue: `${article.articleCode} (${article.title})`,
      createdAt: timestamp,
    });

    return listIncidentKbLinks(db, incident.id);
  });

  return run();
}

export function unlinkKbArticleFromIncident(db, actor, rawIncidentId, rawArticleIdentifier) {
  const incident = requireStaffIncidentAccess(db, actor, rawIncidentId);
  const articleRef = parseKbArticleIdentifier(rawArticleIdentifier);
  const article =
    articleRef.type === 'id'
      ? findKbArticleById(db, articleRef.value)
      : findKbArticleByCode(db, articleRef.value);

  if (!article) {
    throw notFound(`Knowledge base article "${rawArticleIdentifier}" was not found.`);
  }

  const existing = findIncidentKbLink(db, incident.id, article.id);
  if (!existing) {
    throw notFound(
      `Runbook ${article.articleCode} is not linked to incident ${incident.ticketNumber}.`
    );
  }

  const run = db.transaction(() => {
    const timestamp = nowIso();
    deleteIncidentKbLink(db, incident.id, article.id);

    insertAuditLog(db, {
      incidentId: incident.id,
      actorId: actor.id,
      action: 'kb_unlinked',
      fieldName: 'kb_article',
      oldValue: `${article.articleCode} (${article.title})`,
      newValue: null,
      createdAt: timestamp,
    });

    return listIncidentKbLinks(db, incident.id);
  });

  return run();
}

export function getIncidentTriage(db, actor, rawIncidentId) {
  if (actor.role === 'requester') {
    throw forbidden('Only support agents and administrators can view internal triage records.');
  }
  const incident = requireIncidentForRead(db, actor, rawIncidentId);
  return {
    triage: findTriageByIncidentId(db, incident.id),
    priorityMatrix: PRIORITY_MATRIX,
  };
}

export function saveIncidentTriage(db, actor, rawIncidentId, rawBody) {
  assertNoSpoofedActorFields(rawBody, actor.id);
  const incident = requireStaffIncidentAccess(db, actor, rawIncidentId);
  const payload = validateTriagePayload(rawBody);
  const suggestedPriority = PRIORITY_MATRIX[payload.businessImpact][payload.urgency];

  const run = db.transaction(() => {
    const timestamp = nowIso();
    const existingTriage = findTriageByIncidentId(db, incident.id);

    const saved = upsertIncidentTriage(db, {
      incidentId: incident.id,
      affectedPlatform: payload.affectedPlatform,
      affectedUserScope: payload.affectedUserScope,
      affectedUserCount: payload.affectedUserCount,
      businessImpact: payload.businessImpact,
      urgency: payload.urgency,
      suggestedPriority,
      priorityConfirmed: payload.confirmSuggestedPriority,
      clientType: payload.clientType,
      operatingSystem: payload.operatingSystem,
      errorMessage: payload.errorMessage,
      webAppWorks: payload.webAppWorks,
      connectivityAvailable: payload.connectivityAvailable,
      reproducible: payload.reproducible,
      recentChanges: payload.recentChanges,
      evidenceSource: payload.evidenceSource,
      diagnosticNotes: payload.diagnosticNotes,
      updatedByUserId: actor.id,
      timestamp,
    });

    const incidentUpdates = {
      impact: payload.businessImpact,
      urgency: payload.urgency,
      updatedAt: timestamp,
    };

    incidentUpdates.m365Platform = payload.affectedPlatform === 'Other' ? null : payload.affectedPlatform;

    if (payload.confirmSuggestedPriority && suggestedPriority !== incident.priority) {
      incidentUpdates.priority = suggestedPriority;
      incidentUpdates.slaDueAt = addHoursIso(
        incident.createdAt,
        SLA_HOURS_BY_PRIORITY[suggestedPriority]
      );

      insertAuditLog(db, {
        incidentId: incident.id,
        actorId: actor.id,
        action: 'priority_changed',
        fieldName: 'priority',
        oldValue: incident.priority,
        newValue: suggestedPriority,
        createdAt: timestamp,
      });
    }

    updateIncidentFields(db, incident.id, incidentUpdates);

    insertAuditLog(db, {
      incidentId: incident.id,
      actorId: actor.id,
      action: 'triage_updated',
      fieldName: 'triage',
      oldValue: existingTriage
        ? `${existingTriage.affectedPlatform} (${existingTriage.suggestedPriority})`
        : null,
      newValue: `${payload.affectedPlatform} · Suggested ${suggestedPriority}${
        payload.confirmSuggestedPriority ? ' (confirmed)' : ''
      }`,
      createdAt: timestamp,
    });

    return {
      triage: saved,
      priorityMatrix: PRIORITY_MATRIX,
      incidentPriority: payload.confirmSuggestedPriority ? suggestedPriority : incident.priority,
    };
  });

  return run();
}

export function getIncidentDiagnostics(db, actor, rawIncidentId) {
  if (actor.role === 'requester') {
    throw forbidden('Only support agents and administrators can view diagnostic checklists.');
  }
  const incident = requireIncidentForRead(db, actor, rawIncidentId);
  return listDiagnosticSessionsByIncidentId(db, incident.id);
}

export function startIncidentDiagnosticSession(db, actor, rawIncidentId, rawBody) {
  assertNoSpoofedActorFields(rawBody, actor.id);
  const incident = requireStaffIncidentAccess(db, actor, rawIncidentId);
  const payload = validateStartDiagnosticPayload(rawBody);
  const article = resolveKbArticle(db, payload.articleRef);

  const existingSession = findDiagnosticSessionByArticleCode(db, incident.id, article.articleCode);
  if (existingSession) {
    throw conflict(
      `A diagnostic session for ${article.articleCode} already exists on ${incident.ticketNumber}.`,
      'DIAGNOSTIC_SESSION_EXISTS'
    );
  }

  const steps = [];
  let order = 1;
  for (let i = 0; i < (article.diagnosticQuestions || []).length; i += 1) {
    steps.push({
      stepKey: `diag-${i + 1}`,
      stepType: 'diagnostic_question',
      stepTitleSnapshot: article.diagnosticQuestions[i],
      stepOrder: order++,
    });
  }
  for (const proc of article.troubleshootingSteps || []) {
    steps.push({
      stepKey: `proc-${proc.stepNumber}`,
      stepType: 'troubleshooting_step',
      stepTitleSnapshot: `[${proc.osScope}] ${proc.title}`,
      stepOrder: order++,
    });
  }

  const run = db.transaction(() => {
    const timestamp = nowIso();
    const sessionId = insertDiagnosticSessionWithSteps(db, {
      incidentId: incident.id,
      kbArticleId: article.id,
      articleCode: article.articleCode,
      articleTitleSnapshot: article.title,
      startedByUserId: actor.id,
      steps,
      timestamp,
    });

    // Ensure runbook link exists if not already linked
    if (!findIncidentKbLink(db, incident.id, article.id)) {
      insertIncidentKbLink(db, {
        incidentId: incident.id,
        kbArticleId: article.id,
        linkedByUserId: actor.id,
        linkSource: 'manual',
        matchReason: 'Linked automatically when starting diagnostic session',
        createdAt: timestamp,
      });
    }

    insertAuditLog(db, {
      incidentId: incident.id,
      actorId: actor.id,
      action: 'diagnostic_started',
      fieldName: 'diagnostic_session',
      oldValue: null,
      newValue: `${article.articleCode} (${steps.length} steps)`,
      createdAt: timestamp,
    });

    const allSessions = listDiagnosticSessionsByIncidentId(db, incident.id);
    return allSessions.find((s) => s.id === sessionId);
  });

  return run();
}

export function updateIncidentDiagnosticSession(
  db,
  actor,
  rawIncidentId,
  rawSessionId,
  rawBody
) {
  assertNoSpoofedActorFields(rawBody, actor.id);
  const incident = requireStaffIncidentAccess(db, actor, rawIncidentId);
  const sessionId = parsePositiveInt(rawSessionId, 'sessionId');
  const payload = validateUpdateDiagnosticSessionPayload(rawBody);

  const session = findDiagnosticSession(db, incident.id, sessionId);
  if (!session) {
    throw notFound(`Diagnostic session #${sessionId} was not found for this incident.`);
  }

  const run = db.transaction(() => {
    const timestamp = nowIso();
    updateDiagnosticSessionRecord(db, sessionId, {
      status: payload.status,
      outcomeSummary: payload.outcomeSummary,
      timestamp,
    });

    insertAuditLog(db, {
      incidentId: incident.id,
      actorId: actor.id,
      action: 'diagnostic_updated',
      fieldName: 'diagnostic_session',
      oldValue: session.status,
      newValue: payload.status || 'outcome updated',
      createdAt: timestamp,
    });

    const allSessions = listDiagnosticSessionsByIncidentId(db, incident.id);
    return allSessions.find((s) => s.id === sessionId);
  });

  return run();
}

export function updateIncidentDiagnosticStep(
  db,
  actor,
  rawIncidentId,
  rawSessionId,
  rawStepId,
  rawBody
) {
  assertNoSpoofedActorFields(rawBody, actor.id);
  const incident = requireStaffIncidentAccess(db, actor, rawIncidentId);
  const sessionId = parsePositiveInt(rawSessionId, 'sessionId');
  const stepId = parsePositiveInt(rawStepId, 'stepId');
  const payload = validateUpdateDiagnosticStepPayload(rawBody);

  const session = findDiagnosticSession(db, incident.id, sessionId);
  if (!session) {
    throw notFound(`Diagnostic session #${sessionId} was not found for this incident.`);
  }

  const step = findDiagnosticStep(db, incident.id, sessionId, stepId);
  if (!step) {
    throw notFound(`Diagnostic step #${stepId} was not found in session #${sessionId}.`);
  }

  const run = db.transaction(() => {
    const timestamp = nowIso();
    updateDiagnosticStepRecord(db, stepId, sessionId, {
      status: payload.status,
      findingNote: payload.findingNote,
      naReason: payload.naReason,
      updatedByUserId: actor.id,
      timestamp,
    });

    insertAuditLog(db, {
      incidentId: incident.id,
      actorId: actor.id,
      action: 'diagnostic_step_updated',
      fieldName: step.stepKey,
      oldValue: step.status,
      newValue: payload.status,
      createdAt: timestamp,
    });

    const allSessions = listDiagnosticSessionsByIncidentId(db, incident.id);
    return allSessions.find((s) => s.id === sessionId);
  });

  return run();
}

export function getIncidentEscalations(db, actor, rawIncidentId) {
  if (actor.role === 'requester') {
    throw forbidden('Only support agents and administrators can view internal escalation handoffs.');
  }
  const incident = requireIncidentForRead(db, actor, rawIncidentId);
  return listEscalationsByIncidentId(db, incident.id);
}

export function createIncidentEscalation(db, actor, rawIncidentId, rawBody) {
  assertNoSpoofedActorFields(rawBody, actor.id);
  const incident = requireStaffIncidentAccess(db, actor, rawIncidentId);
  const payload = validateEscalationPayload(rawBody);

  const run = db.transaction(() => {
    const timestamp = nowIso();
    const nextAssignee =
      payload.assigneeId !== undefined ? resolveSupportAssignee(db, payload.assigneeId) : undefined;

    const escalationId = insertEscalationRecord(db, {
      incidentId: incident.id,
      escalatedByUserId: actor.id,
      assignedAgentSnapshot: incident.assigneeName || 'Unassigned',
      affectedService: payload.affectedService,
      impact: payload.impact,
      urgency: payload.urgency,
      issueSummary: payload.issueSummary,
      diagnosticStepsCompleted: payload.diagnosticStepsCompleted,
      findings: payload.findings,
      actionsAttempted: payload.actionsAttempted,
      remainingBlockers: payload.remainingBlockers,
      requiredPermissions: payload.requiredPermissions,
      escalationDestination: payload.escalationDestination,
      timestamp,
    });

    const updates = { updatedAt: timestamp };
    if (nextAssignee !== undefined) {
      const nextId = nextAssignee ? nextAssignee.id : null;
      if (nextId !== incident.assigneeId) {
        updates.assigneeId = nextId;
        insertAuditLog(db, {
          incidentId: incident.id,
          actorId: actor.id,
          action: nextAssignee ? 'assigned' : 'unassigned',
          fieldName: 'assignee_id',
          oldValue: incident.assigneeName || 'Unassigned',
          newValue: nextAssignee ? nextAssignee.fullName : 'Unassigned',
          createdAt: timestamp,
        });
      }
    }

    if (incident.status === 'open') {
      updates.status = 'in_progress';
      insertAuditLog(db, {
        incidentId: incident.id,
        actorId: actor.id,
        action: 'status_changed',
        fieldName: 'status',
        oldValue: 'open',
        newValue: 'in_progress',
        createdAt: timestamp,
      });
    }

    updateIncidentFields(db, incident.id, updates);

    insertAuditLog(db, {
      incidentId: incident.id,
      actorId: actor.id,
      action: 'escalated',
      fieldName: 'escalation_destination',
      oldValue: null,
      newValue: `${payload.escalationDestination} (Simulated Handoff)`,
      createdAt: timestamp,
    });

    const list = listEscalationsByIncidentId(db, incident.id);
    return list.find((item) => item.id === escalationId);
  });

  return run();
}

export function getIncidentResolution(db, actor, rawIncidentId) {
  const incident = requireIncidentForRead(db, actor, rawIncidentId);
  const resolution = findResolutionByIncidentId(db, incident.id);
  if (!resolution) return null;

  if (actor.role === 'requester') {
    return {
      incidentId: resolution.incidentId,
      causeType: resolution.causeType,
      causeSummary: resolution.causeSummary,
      resolutionAction: resolution.resolutionAction,
      verificationMethod: resolution.verificationMethod,
      userConfirmationStatus: resolution.userConfirmationStatus,
      finalOutcome: resolution.finalOutcome,
      recordedAt: resolution.recordedAt,
    };
  }
  return resolution;
}

export function saveIncidentResolution(db, actor, rawIncidentId, rawBody) {
  assertNoSpoofedActorFields(rawBody, actor.id);
  const incident = requireStaffIncidentAccess(db, actor, rawIncidentId);
  const payload = validateResolutionPayload(rawBody);

  const run = db.transaction(() => {
    const timestamp = nowIso();

    if (payload.markIncidentResolved && incident.status !== 'resolved') {
      const allowedNext = ALLOWED_STATUS_TRANSITIONS[incident.status] || [];
      if (!allowedNext.includes('resolved')) {
        throw new AppError(
          422,
          'INVALID_STATUS_TRANSITION',
          `Cannot mark incident resolved from current status "${incident.status}".`,
          [{ field: 'status', message: `Invalid transition from ${incident.status}` }]
        );
      }

      updateIncidentFields(db, incident.id, {
        status: 'resolved',
        resolvedAt: incident.resolvedAt || timestamp,
        closedAt: null,
        updatedAt: timestamp,
      });

      insertAuditLog(db, {
        incidentId: incident.id,
        actorId: actor.id,
        action: 'status_changed',
        fieldName: 'status',
        oldValue: incident.status,
        newValue: 'resolved',
        createdAt: timestamp,
      });
    } else {
      updateIncidentFields(db, incident.id, { updatedAt: timestamp });
    }

    const saved = upsertResolutionRecord(db, {
      incidentId: incident.id,
      causeType: payload.causeType,
      causeSummary: payload.causeSummary,
      stepsPerformed: payload.stepsPerformed,
      resolutionAction: payload.resolutionAction,
      verificationMethod: payload.verificationMethod,
      userConfirmationStatus: payload.userConfirmationStatus,
      finalOutcome: payload.finalOutcome,
      runbookHelpfulness: payload.runbookHelpfulness,
      recordedByUserId: actor.id,
      timestamp,
    });

    insertAuditLog(db, {
      incidentId: incident.id,
      actorId: actor.id,
      action: 'resolution_verified',
      fieldName: 'resolution',
      oldValue: null,
      newValue: `${payload.finalOutcome} · ${payload.userConfirmationStatus}`,
      createdAt: timestamp,
    });

    return saved;
  });

  return run();
}

export function getM365ScenariosList(db) {
  return listM365Scenarios(db);
}

export function getM365SupportAnalytics(db, rawQuery) {
  const window = validateAnalyticsQuery(rawQuery, { defaultRange: 'all' });
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const analytics = queryM365SupportAnalytics(db, {
    startAt: window.startAt,
    endAt: window.endAt,
    nowIso: now,
  });

  return {
    range: window.range,
    generatedAt: now,
    ...analytics,
  };
}
