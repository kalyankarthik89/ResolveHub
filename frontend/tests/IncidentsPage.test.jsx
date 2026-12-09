import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { IncidentsPage } from '../src/pages/IncidentsPage';

const MOCK_ADMIN = {
  id: 1,
  fullName: 'Priya Nair',
  email: 'priya.nair@resolvehub.demo',
  role: 'admin',
};

const MOCK_REQUESTER = {
  id: 8,
  fullName: 'Sophia Patel',
  email: 'sophia.patel@resolvehub.demo',
  role: 'requester',
};

const MOCK_USERS = [
  {
    id: 2,
    fullName: 'Marcus Vance',
    email: 'marcus.vance@resolvehub.demo',
    role: 'agent',
    department: 'Network Engineering',
    jobTitle: 'Senior Network Support Engineer',
    isActive: true,
    isDemo: true,
  },
];

const INITIAL_INCIDENTS = [
  {
    id: 1,
    ticketNumber: 'INC-1001',
    title: 'Core switch Gi1/0/24 port flapping',
    description: 'Distribution switch in Building A is logging link flaps.',
    category: 'network',
    priority: 'critical',
    impact: 'enterprise',
    urgency: 'high',
    status: 'in_progress',
    requesterId: 8,
    requesterName: 'Sophia Patel',
    assigneeId: 2,
    assigneeName: 'Marcus Vance',
    isDemo: true,
    slaDueAt: '2026-12-01T12:00:00Z',
    resolvedAt: null,
    closedAt: null,
    createdAt: '2026-12-01T08:00:00Z',
    updatedAt: '2026-12-01T08:00:00Z',
    commentCount: 1,
  },
];

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => payload,
  };
}

describe('IncidentsPage role-aware workflows', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads incidents as admin, validates empty form, attaches CSRF header on create, and updates table', async () => {
    const user = userEvent.setup();
    let incidentsStore = [...INITIAL_INCIDENTS];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      const target = String(url);
      const method = options.method || 'GET';

      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: MOCK_ADMIN, csrfToken: 'csrf-admin-token' } });
      }
      if (target.startsWith('/api/users')) {
        return jsonResponse({ data: MOCK_USERS });
      }
      if (target.startsWith('/api/incidents') && method === 'GET') {
        return jsonResponse({
          data: incidentsStore,
          pagination: { page: 1, limit: 10, total: incidentsStore.length, totalPages: 1 },
        });
      }
      if (target === '/api/incidents' && method === 'POST') {
        const body = JSON.parse(options.body);
        const created = {
          id: 2,
          ticketNumber: 'INC-1031',
          ...body,
          status: 'open',
          requesterId: MOCK_ADMIN.id,
          requesterName: MOCK_ADMIN.fullName,
          assigneeName: 'Marcus Vance',
          isDemo: false,
          slaDueAt: '2026-12-09T12:00:00Z',
          createdAt: '2026-12-09T06:00:00Z',
          updatedAt: '2026-12-09T06:00:00Z',
          comments: [],
          auditLogs: [],
        };
        incidentsStore = [created, ...incidentsStore];
        return jsonResponse({ data: created }, 201);
      }

      throw new Error(`Unexpected fetch: ${method} ${target}`);
    });

    render(
      <MemoryRouter initialEntries={['/incidents']}>
        <AuthProvider>
          <IncidentsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('INC-1001')).toBeInTheDocument();
    });
    expect(within(screen.getByRole('table')).getByText('Demo Seed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Archive INC-1001' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /New Incident/i }));
    const dialog = screen.getByRole('dialog');

    // Client-side validation error when submitting empty form
    await user.click(within(dialog).getByRole('button', { name: 'Create Incident' }));
    expect(
      within(dialog).getByText('Subject must be between 3 and 200 characters.')
    ).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/Subject/i), 'VPN tunnel drops on macOS');
    await user.type(
      within(dialog).getByLabelText(/Description/i),
      'Remote employees lose internal DNS routing after 15 minutes on VPN.'
    );
    await user.selectOptions(within(dialog).getByLabelText(/Category/i), 'vpn');
    await user.selectOptions(within(dialog).getByLabelText(/Assign Support Engineer/i), '2');

    await user.click(within(dialog).getByRole('button', { name: 'Create Incident' }));

    await waitFor(() => {
      expect(screen.getByText('Incident INC-1031 created.')).toBeInTheDocument();
    });
    expect(screen.getByText('INC-1031')).toBeInTheDocument();

    const postCall = fetchSpy.mock.calls.find(
      ([u, opts]) => String(u) === '/api/incidents' && opts?.method === 'POST'
    );
    expect(postCall[1].headers['X-CSRF-Token']).toBe('csrf-admin-token');
  });

  it('opens incident detail drawer, posts a comment, views audit history, and archives an incident', async () => {
    const user = userEvent.setup();
    let incidentsStore = [...INITIAL_INCIDENTS];
    let commentsStore = [
      {
        id: 1,
        incidentId: 1,
        authorId: 2,
        authorName: 'Marcus Vance',
        authorRole: 'agent',
        body: 'Replaced SFP transceiver.',
        isInternal: false,
        createdAt: '2026-12-01T08:30:00Z',
      },
    ];
    const auditStore = [
      {
        id: 1,
        incidentId: 1,
        actorId: 8,
        actorName: 'Sophia Patel',
        action: 'created',
        fieldName: 'status',
        oldValue: null,
        newValue: 'open',
        createdAt: '2026-12-01T08:00:00Z',
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      const target = String(url);
      const method = options.method || 'GET';

      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: MOCK_ADMIN, csrfToken: 'csrf-admin-token' } });
      }
      if (target.startsWith('/api/users')) {
        return jsonResponse({ data: MOCK_USERS });
      }
      if (target === '/api/incidents/1/comments' && method === 'POST') {
        const body = JSON.parse(options.body);
        const createdComment = {
          id: 2,
          incidentId: 1,
          authorId: 1,
          authorName: 'Priya Nair',
          authorRole: 'admin',
          body: body.body,
          isInternal: Boolean(body.isInternal),
          createdAt: '2026-12-09T06:10:00Z',
        };
        commentsStore = [...commentsStore, createdComment];
        return jsonResponse({ data: createdComment }, 201);
      }
      if (target === '/api/incidents/1' && method === 'GET') {
        return jsonResponse({
          data: {
            ...incidentsStore[0],
            requester: { id: 8, fullName: 'Sophia Patel', department: 'Product Engineering' },
            assignee: { id: 2, fullName: 'Marcus Vance', department: 'Network Engineering' },
            comments: commentsStore,
            auditLogs: auditStore,
          },
        });
      }
      if (target === '/api/incidents/1' && method === 'DELETE') {
        incidentsStore = [];
        return jsonResponse({
          data: { id: 1, ticketNumber: 'INC-1001', archived: true, archivedAt: '2026-12-09T06:20:00Z' },
        });
      }
      if (target.startsWith('/api/incidents') && method === 'GET') {
        return jsonResponse({
          data: incidentsStore,
          pagination: { page: 1, limit: 10, total: incidentsStore.length, totalPages: 1 },
        });
      }
      throw new Error(`Unexpected fetch: ${method} ${target}`);
    });

    render(
      <MemoryRouter initialEntries={['/incidents']}>
        <AuthProvider>
          <IncidentsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('INC-1001')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'INC-1001' }));
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByText('Replaced SFP transceiver.')).toBeInTheDocument();

    const commentField = await within(drawer).findByLabelText('Add Comment');
    await user.type(commentField, 'Verified port link stability after firmware update.');
    await user.click(within(drawer).getByRole('button', { name: 'Post Comment' }));

    await waitFor(() => {
      expect(
        within(drawer).getByText('Verified port link stability after firmware update.')
      ).toBeInTheDocument();
    });

    await user.click(within(drawer).getByRole('tab', { name: /Activity History/i }));
    expect(within(drawer).getByText('Sophia Patel')).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: 'Archive' }));
    const confirmDialog = screen.getByRole('dialog', { name: /Archive Incident INC-1001/i });
    await user.click(within(confirmDialog).getByRole('button', { name: 'Confirm Archive' }));

    await waitFor(() => {
      expect(screen.getByText('Incident INC-1001 archived.')).toBeInTheDocument();
    });
    expect(screen.getByText('No matching incidents found')).toBeInTheDocument();
  });

  it('sends URL query parameters, filter changes, and debounced search parameters to API', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: MOCK_ADMIN, csrfToken: 'csrf-admin-token' } });
      }
      if (target.startsWith('/api/users')) {
        return jsonResponse({ data: MOCK_USERS });
      }
      return jsonResponse({
        data: INITIAL_INCIDENTS,
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
    });

    render(
      <MemoryRouter initialEntries={['/incidents?status=open']}>
        <AuthProvider>
          <IncidentsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      const calledUrls = fetchSpy.mock.calls.map(([u]) => String(u));
      expect(calledUrls.some((u) => u.includes('status=open'))).toBe(true);
    });

    await user.selectOptions(screen.getByLabelText('Priority'), 'critical');
    await user.type(screen.getByLabelText('Search Incidents'), 'switch');

    await waitFor(() => {
      const calledUrls = fetchSpy.mock.calls.map(([u]) => String(u));
      expect(
        calledUrls.some((u) => u.includes('priority=critical') && u.includes('search=switch'))
      ).toBe(true);
    });
  });

  it('hides admin/agent edit, archive, and internal note controls for requester role', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      const target = String(url);
      const method = options.method || 'GET';

      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: MOCK_REQUESTER, csrfToken: 'csrf-req-token' } });
      }
      if (target === '/api/incidents/1' && method === 'GET') {
        return jsonResponse({
          data: {
            ...INITIAL_INCIDENTS[0],
            requester: { id: 8, fullName: 'Sophia Patel', department: 'Product Engineering' },
            assignee: { id: 2, fullName: 'Marcus Vance', department: 'Network Engineering' },
            comments: [],
            auditLogs: [],
          },
        });
      }
      if (target.startsWith('/api/incidents') && method === 'GET') {
        return jsonResponse({
          data: INITIAL_INCIDENTS,
          pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
        });
      }
      throw new Error(`Unexpected fetch: ${method} ${target}`);
    });

    render(
      <MemoryRouter initialEntries={['/incidents']}>
        <AuthProvider>
          <IncidentsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('INC-1001')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: 'Edit INC-1001' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Archive INC-1001' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View INC-1001' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'View INC-1001' }));
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).queryByText('Internal agent work note')).not.toBeInTheDocument();
  });

  it('dismisses modal on Escape and restores focus to trigger button', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: MOCK_ADMIN, csrfToken: 'csrf-admin-token' } });
      }
      if (target.startsWith('/api/users')) {
        return jsonResponse({ data: MOCK_USERS });
      }
      return jsonResponse({
        data: INITIAL_INCIDENTS,
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
    });

    render(
      <MemoryRouter initialEntries={['/incidents']}>
        <AuthProvider>
          <IncidentsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    const newIncidentBtn = await screen.findByRole('button', { name: /New Incident/i });
    newIncidentBtn.focus();
    await user.click(newIncidentBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(newIncidentBtn).toHaveFocus();
  });
});
