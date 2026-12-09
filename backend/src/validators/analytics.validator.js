import { badRequest } from '../errors/AppError.js';

export const ALLOWED_DATE_RANGES = ['7d', '30d', '90d', 'all'];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseDateBoundary(rawValue, fieldName, endOfDay = false) {
  if (typeof rawValue !== 'string' || !ISO_DATE_RE.test(rawValue.trim())) {
    throw badRequest(`${fieldName} must be in YYYY-MM-DD format.`, [
      { field: fieldName, message: 'Expected YYYY-MM-DD' },
    ]);
  }
  const iso = `${rawValue.trim()}T${endOfDay ? '23:59:59' : '00:00:00'}Z`;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    throw badRequest(`${fieldName} is not a valid calendar date.`, [
      { field: fieldName, message: 'Invalid date' },
    ]);
  }
  // Ensure YYYY-MM-DD did not overflow (e.g. 2026-02-31)
  const check = new Date(parsed).toISOString().slice(0, 10);
  if (check !== rawValue.trim()) {
    throw badRequest(`${fieldName} is not a valid calendar date.`, [
      { field: fieldName, message: 'Invalid date' },
    ]);
  }
  return iso;
}

export function validateAnalyticsQuery(query = {}, { defaultRange = '30d', referenceNow = new Date() } = {}) {
  const hasCustomDates = query.startDate !== undefined || query.endDate !== undefined;

  if (hasCustomDates) {
    const startAt = query.startDate
      ? parseDateBoundary(query.startDate, 'startDate', false)
      : null;
    const endAt = query.endDate
      ? parseDateBoundary(query.endDate, 'endDate', true)
      : null;

    if (startAt && endAt && startAt > endAt) {
      throw badRequest('startDate must be earlier than or equal to endDate.', [
        { field: 'startDate', message: 'Cannot be after endDate' },
      ]);
    }

    return {
      range: 'custom',
      startAt,
      endAt,
      granularity: startAt && endAt && Date.parse(endAt) - Date.parse(startAt) > 45 * 86400_000
        ? 'week'
        : 'day',
    };
  }

  const range = query.range ?? defaultRange;
  if (!ALLOWED_DATE_RANGES.includes(range)) {
    throw badRequest(
      `Invalid range "${range}". Allowed values: ${ALLOWED_DATE_RANGES.join(', ')}.`,
      [{ field: 'range', message: `Must be one of: ${ALLOWED_DATE_RANGES.join(', ')}` }]
    );
  }

  if (range === 'all') {
    return {
      range: 'all',
      startAt: null,
      endAt: null,
      granularity: 'day',
    };
  }

  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const startAt = new Date(referenceNow.getTime() - days * 86400 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z');

  return {
    range,
    startAt,
    endAt: null,
    granularity: range === '90d' ? 'week' : 'day',
  };
}
