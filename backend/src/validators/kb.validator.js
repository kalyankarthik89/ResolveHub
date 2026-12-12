import { KB_PLATFORMS, KB_SUPPORT_LEVELS } from '../constants/kb.constants.js';
import { badRequest } from '../errors/AppError.js';
import { parsePositiveInt } from './incident.validator.js';

const KB_CODE_PATTERN = /^KB-M365-\d{3,}$/i;

function validateOptionalEnum(value, allowed, fieldName) {
  if (value === undefined || value === '') return undefined;
  if (!allowed.includes(value)) {
    throw badRequest(`Invalid ${fieldName}: "${value}". Allowed values: ${allowed.join(', ')}.`, [
      { field: fieldName, message: `Must be one of: ${allowed.join(', ')}` },
    ]);
  }
  return value;
}

export function validateListKbArticlesQuery(query = {}) {
  const page = query.page !== undefined && query.page !== '' ? parsePositiveInt(query.page, 'page') : 1;

  let limit = 10;
  if (query.limit !== undefined && query.limit !== '') {
    limit = parsePositiveInt(query.limit, 'limit');
    if (limit > 50) {
      throw badRequest('limit must not exceed 50.', [
        { field: 'limit', message: 'Must be between 1 and 50' },
      ]);
    }
  }

  const platform = validateOptionalEnum(query.platform, KB_PLATFORMS, 'platform');
  const supportLevel = validateOptionalEnum(
    query.supportLevel,
    KB_SUPPORT_LEVELS,
    'supportLevel'
  );

  let search;
  if (query.search !== undefined && query.search !== '') {
    if (typeof query.search !== 'string') {
      throw badRequest('search must be a string.', [
        { field: 'search', message: 'Must be a string' },
      ]);
    }
    const trimmed = query.search.trim();
    if (trimmed.length > 120) {
      throw badRequest('search must not exceed 120 characters.', [
        { field: 'search', message: 'Length must be 120 characters or fewer' },
      ]);
    }
    if (trimmed.length > 0) {
      search = trimmed;
    }
  }

  return {
    page,
    limit,
    platform,
    supportLevel,
    search,
  };
}

export function parseKbArticleIdentifier(rawId) {
  if (typeof rawId !== 'string' && typeof rawId !== 'number') {
    throw badRequest('Article identifier is required.', [
      { field: 'id', message: 'Must be a positive integer or article code' },
    ]);
  }

  const normalized = String(rawId).trim();
  if (!normalized) {
    throw badRequest('Article identifier is required.', [
      { field: 'id', message: 'Must be a positive integer or article code' },
    ]);
  }

  if (/^\d+$/.test(normalized)) {
    const id = parsePositiveInt(normalized, 'id');
    return { type: 'id', value: id };
  }

  if (KB_CODE_PATTERN.test(normalized)) {
    return { type: 'code', value: normalized.toUpperCase() };
  }

  throw badRequest('Invalid article identifier. Provide a numeric ID or KB-M365-XXX code.', [
    { field: 'id', message: 'Must be a positive integer or KB-M365-XXX code' },
  ]);
}
