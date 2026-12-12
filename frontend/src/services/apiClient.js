export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Held strictly in JS memory (never localStorage or sessionStorage).
let csrfTokenInMemory = null;
let unauthorizedHandler = null;

export function setCsrfToken(token) {
  csrfTokenInMemory = token || null;
}

export function clearCsrfToken() {
  csrfTokenInMemory = null;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

async function apiRequest(
  path,
  { method = 'GET', body, signal, skipUnauthorizedCallback = false } = {}
) {
  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (STATE_CHANGING_METHODS.has(method) && csrfTokenInMemory) {
    headers['X-CSRF-Token'] = csrfTokenInMemory;
  }

  const response = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedCallback && unauthorizedHandler) {
      unauthorizedHandler();
    }

    const message =
      payload?.error?.message || `Request failed with HTTP ${response.status}`;
    throw new ApiError(message, {
      status: response.status,
      code: payload?.error?.code,
      details: payload?.error?.details,
    });
  }

  return payload;
}

export async function fetchApiHealth(signal) {
  return apiRequest('/api/health', { signal, skipUnauthorizedCallback: true });
}

export async function loginUser({ email, password }) {
  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    skipUnauthorizedCallback: true,
  });
  setCsrfToken(res?.data?.csrfToken);
  return res;
}

export async function logoutUser() {
  try {
    return await apiRequest('/api/auth/logout', {
      method: 'POST',
      skipUnauthorizedCallback: true,
    });
  } finally {
    clearCsrfToken();
  }
}

export async function fetchCurrentSession(signal) {
  const res = await apiRequest('/api/auth/me', {
    signal,
    skipUnauthorizedCallback: true,
  });
  setCsrfToken(res?.data?.csrfToken);
  return res;
}

export async function changePassword({ currentPassword, newPassword }) {
  const res = await apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
  setCsrfToken(res?.data?.csrfToken);
  return res;
}

export async function fetchIncidents(params = {}, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  return apiRequest(`/api/incidents${qs ? `?${qs}` : ''}`, { signal });
}

export async function fetchIncidentById(id, signal) {
  return apiRequest(`/api/incidents/${id}`, { signal });
}

export async function createIncident(payload) {
  return apiRequest('/api/incidents', {
    method: 'POST',
    body: payload,
  });
}

export async function updateIncident(id, payload) {
  return apiRequest(`/api/incidents/${id}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function archiveIncident(id, payload) {
  return apiRequest(`/api/incidents/${id}`, {
    method: 'DELETE',
    body: payload,
  });
}

export async function addIncidentComment(id, payload) {
  return apiRequest(`/api/incidents/${id}/comments`, {
    method: 'POST',
    body: payload,
  });
}

export async function fetchUsers(params = {}, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  return apiRequest(`/api/users${qs ? `?${qs}` : ''}`, { signal });
}

export async function createUserAccount(payload) {
  return apiRequest('/api/users', {
    method: 'POST',
    body: payload,
  });
}

export async function updateUserAccount(id, payload) {
  return apiRequest(`/api/users/${id}`, {
    method: 'PATCH',
    body: payload,
  });
}

function buildQuerySuffix(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchDashboardSummary(params = {}, signal) {
  return apiRequest(`/api/dashboard/summary${buildQuerySuffix(params)}`, { signal });
}

export async function fetchAnalyticsTrends(params = {}, signal) {
  return apiRequest(`/api/analytics/trends${buildQuerySuffix(params)}`, { signal });
}

export async function fetchAnalyticsDistribution(params = {}, signal) {
  return apiRequest(`/api/analytics/distribution${buildQuerySuffix(params)}`, { signal });
}

export async function fetchAnalyticsSla(params = {}, signal) {
  return apiRequest(`/api/analytics/sla${buildQuerySuffix(params)}`, { signal });
}

export async function fetchAnalyticsTeamWorkload(params = {}, signal) {
  return apiRequest(`/api/analytics/team-workload${buildQuerySuffix(params)}`, { signal });
}

export async function fetchKbArticles(params = {}, signal) {
  return apiRequest(`/api/kb/articles${buildQuerySuffix(params)}`, { signal });
}

export async function fetchKbArticleById(idOrCode, signal) {
  return apiRequest(`/api/kb/articles/${encodeURIComponent(idOrCode)}`, { signal });
}
