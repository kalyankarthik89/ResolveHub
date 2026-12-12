import {
  INCIDENT_CATEGORIES,
  INCIDENT_IMPACTS,
  INCIDENT_URGENCIES,
} from '../constants/incident.constants.js';
import {
  DIAGNOSTIC_SESSION_STATUSES,
  DIAGNOSTIC_STEP_STATUSES,
  ESCALATION_DESTINATIONS,
  KB_PLATFORMS,
  RESOLUTION_CAUSE_TYPES,
  RESOLUTION_FINAL_OUTCOMES,
  RESOLUTION_USER_CONFIRMATION_STATUSES,
  RUNBOOK_HELPFULNESS_OPTIONS,
  TRIAGE_CLIENT_TYPES,
  TRIAGE_CONNECTIVITY_OPTIONS,
  TRIAGE_EVIDENCE_SOURCES,
  TRIAGE_OPERATING_SYSTEMS,
  TRIAGE_PLATFORMS,
  TRIAGE_REPRODUCIBILITY_OPTIONS,
  TRIAGE_USER_SCOPES,
  TRIAGE_WEB_WORKS_OPTIONS,
} from '../constants/kb.constants.js';
import { badRequest } from '../errors/AppError.js';
import { parsePositiveInt } from './incident.validator.js';
import { parseKbArticleIdentifier } from './kb.validator.js';

function assertObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object.');
  }
}

function validateEnum(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    throw badRequest(`Invalid ${fieldName}: "${value}". Allowed values: ${allowed.join(', ')}.`, [
      { field: fieldName, message: `Must be one of: ${allowed.join(', ')}` },
    ]);
  }
  return value;
}

function validateString(value, fieldName, { min = 0, max = 1000, required = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw badRequest(`${fieldName} is required.`, [{ field: fieldName, message: 'Required' }]);
    }
    return null;
  }
  if (typeof value !== 'string') {
    throw badRequest(`${fieldName} must be a string.`, [
      { field: fieldName, message: 'Must be a string' },
    ]);
  }
  const trimmed = value.trim();
  if (required && trimmed.length === 0) {
    throw badRequest(`${fieldName} is required.`, [{ field: fieldName, message: 'Required' }]);
  }
  if (trimmed.length < min || trimmed.length > max) {
    throw badRequest(`${fieldName} must be between ${min} and ${max} characters.`, [
      { field: fieldName, message: `Length must be between ${min} and ${max}` },
    ]);
  }
  return trimmed;
}

export function validateRecommendationsQuery(query = {}) {
  const incidentId =
    query.incidentId !== undefined && query.incidentId !== ''
      ? parsePositiveInt(query.incidentId, 'incidentId')
      : undefined;

  const platform =
    query.platform !== undefined && query.platform !== ''
      ? validateEnum(query.platform, KB_PLATFORMS, 'platform')
      : undefined;

  const category =
    query.category !== undefined && query.category !== ''
      ? validateEnum(query.category, INCIDENT_CATEGORIES, 'category')
      : undefined;

  const title = validateString(query.title, 'title', { min: 0, max: 250 }) || '';
  const description =
    validateString(query.description, 'description', { min: 0, max: 5000 }) || '';

  return { incidentId, platform, category, title, description };
}

export function validateLinkKbPayload(body) {
  assertObject(body);
  const rawIdentifier = body.articleCode ?? body.kbArticleId;
  if (rawIdentifier === undefined || rawIdentifier === null || rawIdentifier === '') {
    throw badRequest('kbArticleId or articleCode is required.', [
      { field: 'kbArticleId', message: 'Required' },
    ]);
  }
  const articleRef = parseKbArticleIdentifier(rawIdentifier);
  const linkSource = body.linkSource
    ? validateEnum(body.linkSource, ['manual', 'recommended'], 'linkSource')
    : 'manual';
  const matchReason = validateString(body.matchReason, 'matchReason', { min: 0, max: 400 });

  return { articleRef, linkSource, matchReason };
}

export function validateTriagePayload(body) {
  assertObject(body);

  if (!body.affectedPlatform) {
    throw badRequest('affectedPlatform is required.', [
      { field: 'affectedPlatform', message: 'Required' },
    ]);
  }
  const affectedPlatform = validateEnum(
    body.affectedPlatform,
    TRIAGE_PLATFORMS,
    'affectedPlatform'
  );

  const affectedUserScope = body.affectedUserScope
    ? validateEnum(body.affectedUserScope, TRIAGE_USER_SCOPES, 'affectedUserScope')
    : 'single_user';

  let affectedUserCount = null;
  if (
    body.affectedUserCount !== undefined &&
    body.affectedUserCount !== null &&
    body.affectedUserCount !== ''
  ) {
    affectedUserCount = parsePositiveInt(body.affectedUserCount, 'affectedUserCount');
    if (affectedUserCount > 100000) {
      throw badRequest('affectedUserCount must not exceed 100000.', [
        { field: 'affectedUserCount', message: 'Must be <= 100000' },
      ]);
    }
  }

  if (!body.businessImpact) {
    throw badRequest('businessImpact is required.', [
      { field: 'businessImpact', message: 'Required' },
    ]);
  }
  const businessImpact = validateEnum(body.businessImpact, INCIDENT_IMPACTS, 'businessImpact');

  if (!body.urgency) {
    throw badRequest('urgency is required.', [{ field: 'urgency', message: 'Required' }]);
  }
  const urgency = validateEnum(body.urgency, INCIDENT_URGENCIES, 'urgency');

  const clientType = body.clientType
    ? validateEnum(body.clientType, TRIAGE_CLIENT_TYPES, 'clientType')
    : null;

  const operatingSystem = body.operatingSystem
    ? validateEnum(body.operatingSystem, TRIAGE_OPERATING_SYSTEMS, 'operatingSystem')
    : null;

  const errorMessage = validateString(body.errorMessage, 'errorMessage', { min: 0, max: 500 });
  const webAppWorks = body.webAppWorks
    ? validateEnum(body.webAppWorks, TRIAGE_WEB_WORKS_OPTIONS, 'webAppWorks')
    : 'not_tested';
  const connectivityAvailable = body.connectivityAvailable
    ? validateEnum(
        body.connectivityAvailable,
        TRIAGE_CONNECTIVITY_OPTIONS,
        'connectivityAvailable'
      )
    : 'not_tested';
  const reproducible = body.reproducible
    ? validateEnum(body.reproducible, TRIAGE_REPRODUCIBILITY_OPTIONS, 'reproducible')
    : 'not_tested';
  const recentChanges = validateString(body.recentChanges, 'recentChanges', { min: 0, max: 1000 });
  const evidenceSource = body.evidenceSource
    ? validateEnum(body.evidenceSource, TRIAGE_EVIDENCE_SOURCES, 'evidenceSource')
    : 'agent_observation';
  const diagnosticNotes = validateString(body.diagnosticNotes, 'diagnosticNotes', {
    min: 0,
    max: 3000,
  });

  if (
    body.confirmSuggestedPriority !== undefined &&
    typeof body.confirmSuggestedPriority !== 'boolean'
  ) {
    throw badRequest('confirmSuggestedPriority must be a boolean.', [
      { field: 'confirmSuggestedPriority', message: 'Must be boolean' },
    ]);
  }

  return {
    affectedPlatform,
    affectedUserScope,
    affectedUserCount,
    businessImpact,
    urgency,
    clientType,
    operatingSystem,
    errorMessage,
    webAppWorks,
    connectivityAvailable,
    reproducible,
    recentChanges,
    evidenceSource,
    diagnosticNotes,
    confirmSuggestedPriority: Boolean(body.confirmSuggestedPriority),
  };
}

export function validateStartDiagnosticPayload(body) {
  assertObject(body);
  const rawIdentifier = body.articleCode ?? body.kbArticleId;
  if (rawIdentifier === undefined || rawIdentifier === null || rawIdentifier === '') {
    throw badRequest('kbArticleId or articleCode is required.', [
      { field: 'kbArticleId', message: 'Required' },
    ]);
  }
  return {
    articleRef: parseKbArticleIdentifier(rawIdentifier),
  };
}

export function validateUpdateDiagnosticSessionPayload(body) {
  assertObject(body);
  const status = body.status
    ? validateEnum(body.status, DIAGNOSTIC_SESSION_STATUSES, 'status')
    : undefined;
  const outcomeSummary =
    body.outcomeSummary !== undefined
      ? validateString(body.outcomeSummary, 'outcomeSummary', { min: 0, max: 2000 })
      : undefined;

  if (status === undefined && outcomeSummary === undefined) {
    throw badRequest('Provide status or outcomeSummary to update diagnostic session.');
  }
  return { status, outcomeSummary };
}

export function validateUpdateDiagnosticStepPayload(body) {
  assertObject(body);
  if (!body.status) {
    throw badRequest('status is required.', [{ field: 'status', message: 'Required' }]);
  }
  const status = validateEnum(body.status, DIAGNOSTIC_STEP_STATUSES, 'status');
  const findingNote = validateString(body.findingNote, 'findingNote', { min: 0, max: 1500 });
  const naReason = validateString(body.naReason, 'naReason', { min: 0, max: 500 });

  if (status === 'not_applicable' && (!naReason || naReason.length < 3)) {
    throw badRequest('naReason (at least 3 characters) is required when marking a step not_applicable.', [
      { field: 'naReason', message: 'Reason required for Not Applicable steps' },
    ]);
  }

  return {
    status,
    findingNote,
    naReason: status === 'not_applicable' ? naReason : null,
  };
}

export function validateEscalationPayload(body) {
  assertObject(body);
  const affectedService = validateString(body.affectedService, 'affectedService', {
    min: 2,
    max: 150,
    required: true,
  });
  if (!body.impact) {
    throw badRequest('impact is required.', [{ field: 'impact', message: 'Required' }]);
  }
  const impact = validateEnum(body.impact, INCIDENT_IMPACTS, 'impact');

  if (!body.urgency) {
    throw badRequest('urgency is required.', [{ field: 'urgency', message: 'Required' }]);
  }
  const urgency = validateEnum(body.urgency, INCIDENT_URGENCIES, 'urgency');

  const issueSummary = validateString(body.issueSummary, 'issueSummary', {
    min: 10,
    max: 2000,
    required: true,
  });
  const diagnosticStepsCompleted = validateString(
    body.diagnosticStepsCompleted,
    'diagnosticStepsCompleted',
    { min: 3, max: 2000, required: true }
  );
  const findings = validateString(body.findings, 'findings', {
    min: 5,
    max: 2000,
    required: true,
  });
  const actionsAttempted = validateString(body.actionsAttempted, 'actionsAttempted', {
    min: 5,
    max: 2000,
    required: true,
  });
  const remainingBlockers = validateString(body.remainingBlockers, 'remainingBlockers', {
    min: 5,
    max: 2000,
    required: true,
  });
  const requiredPermissions = validateString(body.requiredPermissions, 'requiredPermissions', {
    min: 3,
    max: 500,
    required: true,
  });

  if (!body.escalationDestination) {
    throw badRequest('escalationDestination is required.', [
      { field: 'escalationDestination', message: 'Required' },
    ]);
  }
  const escalationDestination = validateEnum(
    body.escalationDestination,
    ESCALATION_DESTINATIONS,
    'escalationDestination'
  );

  let assigneeId;
  if (body.assigneeId !== undefined) {
    assigneeId =
      body.assigneeId === null || body.assigneeId === ''
        ? null
        : parsePositiveInt(body.assigneeId, 'assigneeId');
  }

  return {
    affectedService,
    impact,
    urgency,
    issueSummary,
    diagnosticStepsCompleted,
    findings,
    actionsAttempted,
    remainingBlockers,
    requiredPermissions,
    escalationDestination,
    assigneeId,
  };
}

export function validateResolutionPayload(body) {
  assertObject(body);

  if (!body.causeType) {
    throw badRequest('causeType is required.', [{ field: 'causeType', message: 'Required' }]);
  }
  const causeType = validateEnum(body.causeType, RESOLUTION_CAUSE_TYPES, 'causeType');

  const causeSummary = validateString(body.causeSummary, 'causeSummary', {
    min: 5,
    max: 2000,
    required: true,
  });
  const stepsPerformed = validateString(body.stepsPerformed, 'stepsPerformed', {
    min: 5,
    max: 3000,
    required: true,
  });
  const resolutionAction = validateString(body.resolutionAction, 'resolutionAction', {
    min: 5,
    max: 2000,
    required: true,
  });
  const verificationMethod = validateString(body.verificationMethod, 'verificationMethod', {
    min: 5,
    max: 1500,
    required: true,
  });

  if (!body.userConfirmationStatus) {
    throw badRequest('userConfirmationStatus is required.', [
      { field: 'userConfirmationStatus', message: 'Required' },
    ]);
  }
  const userConfirmationStatus = validateEnum(
    body.userConfirmationStatus,
    RESOLUTION_USER_CONFIRMATION_STATUSES,
    'userConfirmationStatus'
  );

  if (!body.finalOutcome) {
    throw badRequest('finalOutcome is required.', [{ field: 'finalOutcome', message: 'Required' }]);
  }
  const finalOutcome = validateEnum(
    body.finalOutcome,
    RESOLUTION_FINAL_OUTCOMES,
    'finalOutcome'
  );

  const runbookHelpfulness = body.runbookHelpfulness
    ? validateEnum(body.runbookHelpfulness, RUNBOOK_HELPFULNESS_OPTIONS, 'runbookHelpfulness')
    : null;

  if (
    body.markIncidentResolved !== undefined &&
    typeof body.markIncidentResolved !== 'boolean'
  ) {
    throw badRequest('markIncidentResolved must be a boolean.', [
      { field: 'markIncidentResolved', message: 'Must be boolean' },
    ]);
  }

  return {
    causeType,
    causeSummary,
    stepsPerformed,
    resolutionAction,
    verificationMethod,
    userConfirmationStatus,
    finalOutcome,
    runbookHelpfulness,
    markIncidentResolved: Boolean(body.markIncidentResolved),
  };
}
