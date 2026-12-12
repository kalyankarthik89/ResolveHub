import {
  INCIDENT_CATEGORIES,
  INCIDENT_IMPACTS,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  INCIDENT_URGENCIES,
  PRIORITY_MATRIX,
  SORT_COLUMN_MAP,
} from '../constants/incident.constants.js';
import { KB_PLATFORMS } from '../constants/kb.constants.js';
import { badRequest } from '../errors/AppError.js';

export function parsePositiveInt(rawValue, fieldName) {
  const num = Number(rawValue);
  if (!Number.isInteger(num) || num <= 0 || String(rawValue).trim() === '') {
    throw badRequest(`${fieldName} must be a positive integer.`, [
      { field: fieldName, message: 'Must be a positive integer' },
    ]);
  }
  return num;
}

function validateEnum(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    throw badRequest(`Invalid ${fieldName}: "${value}". Allowed values: ${allowed.join(', ')}.`, [
      { field: fieldName, message: `Must be one of: ${allowed.join(', ')}` },
    ]);
  }
  return value;
}

function validateStringLength(value, fieldName, { min, max }) {
  if (typeof value !== 'string') {
    throw badRequest(`${fieldName} must be a string.`, [
      { field: fieldName, message: 'Must be a string' },
    ]);
  }
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw badRequest(`${fieldName} must be between ${min} and ${max} characters.`, [
      { field: fieldName, message: `Length must be between ${min} and ${max} characters` },
    ]);
  }
  return trimmed;
}

export function validateListIncidentsQuery(query = {}) {
  const page = query.page !== undefined ? parsePositiveInt(query.page, 'page') : 1;

  let limit = 10;
  if (query.limit !== undefined) {
    limit = parsePositiveInt(query.limit, 'limit');
    if (limit > 100) {
      throw badRequest('limit must not exceed 100.', [
        { field: 'limit', message: 'Must be between 1 and 100' },
      ]);
    }
  }

  const status = query.status ? validateEnum(query.status, INCIDENT_STATUSES, 'status') : undefined;
  const priority = query.priority
    ? validateEnum(query.priority, INCIDENT_PRIORITIES, 'priority')
    : undefined;
  const category = query.category
    ? validateEnum(query.category, INCIDENT_CATEGORIES, 'category')
    : undefined;
  const m365Platform = query.m365Platform
    ? validateEnum(query.m365Platform, KB_PLATFORMS, 'm365Platform')
    : undefined;

  let assigneeId;
  if (query.assigneeId !== undefined && query.assigneeId !== '') {
    assigneeId =
      query.assigneeId === 'unassigned'
        ? 'unassigned'
        : parsePositiveInt(query.assigneeId, 'assigneeId');
  }

  const sortBy = query.sortBy || 'createdAt';
  if (!Object.prototype.hasOwnProperty.call(SORT_COLUMN_MAP, sortBy)) {
    throw badRequest(
      `Invalid sortBy: "${sortBy}". Allowed fields: ${Object.keys(SORT_COLUMN_MAP).join(', ')}.`,
      [{ field: 'sortBy', message: 'Unsupported sort field' }]
    );
  }

  const rawOrder = (query.sortOrder || 'desc').toLowerCase();
  if (rawOrder !== 'asc' && rawOrder !== 'desc') {
    throw badRequest('Invalid sortOrder. Allowed values: asc, desc.', [
      { field: 'sortOrder', message: 'Must be asc or desc' },
    ]);
  }

  let search;
  if (query.search !== undefined && query.search !== '') {
    search = validateStringLength(String(query.search), 'search', { min: 1, max: 120 });
  }

  let includeArchived = false;
  if (query.includeArchived !== undefined) {
    if (query.includeArchived === 'true' || query.includeArchived === true) {
      includeArchived = true;
    } else if (query.includeArchived !== 'false' && query.includeArchived !== false) {
      throw badRequest('includeArchived must be true or false.', [
        { field: 'includeArchived', message: 'Must be boolean' },
      ]);
    }
  }

  return {
    page,
    limit,
    status,
    priority,
    category,
    m365Platform,
    assigneeId,
    sortBy,
    sortOrder: rawOrder,
    search,
    includeArchived,
  };
}

export function validateCreateIncidentPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object.');
  }

  const title = validateStringLength(body.title, 'title', { min: 3, max: 200 });
  const description = validateStringLength(body.description, 'description', {
    min: 10,
    max: 5000,
  });

  if (!body.category) {
    throw badRequest('category is required.', [{ field: 'category', message: 'Required' }]);
  }
  const category = validateEnum(body.category, INCIDENT_CATEGORIES, 'category');

  const impact = body.impact
    ? validateEnum(body.impact, INCIDENT_IMPACTS, 'impact')
    : 'individual';
  const urgency = body.urgency
    ? validateEnum(body.urgency, INCIDENT_URGENCIES, 'urgency')
    : 'medium';

  const priority = body.priority
    ? validateEnum(body.priority, INCIDENT_PRIORITIES, 'priority')
    : PRIORITY_MATRIX[impact][urgency];

  const requesterId =
    body.requesterId !== undefined && body.requesterId !== null && body.requesterId !== ''
      ? parsePositiveInt(body.requesterId, 'requesterId')
      : undefined;

  let assigneeId = null;
  if (body.assigneeId !== undefined && body.assigneeId !== null && body.assigneeId !== '') {
    assigneeId = parsePositiveInt(body.assigneeId, 'assigneeId');
  }

  let m365Platform = null;
  if (body.m365Platform !== undefined && body.m365Platform !== null && body.m365Platform !== '') {
    m365Platform = validateEnum(body.m365Platform, KB_PLATFORMS, 'm365Platform');
  }

  return {
    title,
    description,
    category,
    impact,
    urgency,
    priority,
    requesterId,
    assigneeId,
    m365Platform,
  };
}

const PATCH_ALLOWED_FIELDS = [
  'title',
  'description',
  'category',
  'priority',
  'impact',
  'urgency',
  'status',
  'assigneeId',
  'm365Platform',
];

export function validateUpdateIncidentPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object.');
  }

  const hasUpdatableField = PATCH_ALLOWED_FIELDS.some((field) =>
    Object.prototype.hasOwnProperty.call(body, field)
  );

  if (!hasUpdatableField) {
    throw badRequest('At least one updatable incident field must be provided.');
  }

  const parsed = {};

  if (Object.prototype.hasOwnProperty.call(body, 'title')) {
    parsed.title = validateStringLength(body.title, 'title', { min: 3, max: 200 });
  }

  if (Object.prototype.hasOwnProperty.call(body, 'description')) {
    parsed.description = validateStringLength(body.description, 'description', {
      min: 10,
      max: 5000,
    });
  }

  if (Object.prototype.hasOwnProperty.call(body, 'category')) {
    parsed.category = validateEnum(body.category, INCIDENT_CATEGORIES, 'category');
  }

  if (Object.prototype.hasOwnProperty.call(body, 'priority')) {
    parsed.priority = validateEnum(body.priority, INCIDENT_PRIORITIES, 'priority');
  }

  if (Object.prototype.hasOwnProperty.call(body, 'impact')) {
    parsed.impact = validateEnum(body.impact, INCIDENT_IMPACTS, 'impact');
  }

  if (Object.prototype.hasOwnProperty.call(body, 'urgency')) {
    parsed.urgency = validateEnum(body.urgency, INCIDENT_URGENCIES, 'urgency');
  }

  if (Object.prototype.hasOwnProperty.call(body, 'status')) {
    parsed.status = validateEnum(body.status, INCIDENT_STATUSES, 'status');
  }

  if (Object.prototype.hasOwnProperty.call(body, 'assigneeId')) {
    if (body.assigneeId === null || body.assigneeId === '') {
      parsed.assigneeId = null;
    } else {
      parsed.assigneeId = parsePositiveInt(body.assigneeId, 'assigneeId');
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'm365Platform')) {
    if (body.m365Platform === null || body.m365Platform === '') {
      parsed.m365Platform = null;
    } else {
      parsed.m365Platform = validateEnum(body.m365Platform, KB_PLATFORMS, 'm365Platform');
    }
  }

  if (body.actorId !== undefined && body.actorId !== null && body.actorId !== '') {
    parsed.actorId = parsePositiveInt(body.actorId, 'actorId');
  }

  return parsed;
}

export function validateCreateCommentPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Request body must be a JSON object.');
  }

  const commentBody = validateStringLength(body.body, 'body', { min: 1, max: 2000 });

  const authorId =
    body.authorId !== undefined && body.authorId !== null && body.authorId !== ''
      ? parsePositiveInt(body.authorId, 'authorId')
      : undefined;

  let isInternal = false;
  if (body.isInternal !== undefined) {
    if (typeof body.isInternal !== 'boolean') {
      throw badRequest('isInternal must be a boolean.', [
        { field: 'isInternal', message: 'Must be boolean' },
      ]);
    }
    isInternal = body.isInternal;
  }

  return {
    body: commentBody,
    authorId,
    isInternal,
  };
}

export function validateUsersQuery(query = {}) {
  const allowedRoles = ['admin', 'agent', 'requester'];
  const role = query.role ? validateEnum(query.role, allowedRoles, 'role') : undefined;
  const assignableOnly = query.assignable === 'true';
  const activeOnly = query.activeOnly !== 'false';

  return { role, assignableOnly, activeOnly };
}
