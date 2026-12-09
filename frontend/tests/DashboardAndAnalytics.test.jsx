import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { AnalyticsPage } from '../src/pages/AnalyticsPage';
import { DashboardPage } from '../src/pages/DashboardPage';

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => payload,
  };
}

const ADMIN_USER = {
  id: 1,
  fullName: 'Priya Nair',
  email: 'priya.nair@resolvehub.demo',
  role: 'admin',
};

const REQUESTER_USER = {
  id: 8,
  fullName: 'Sophia Patel',
  email: 'sophia.patel@resolvehub.demo',
  role: 'requester',
};

const DASHBOARD_PAYLOAD = {
  scope: 'system',
  range: 'all',
  generatedAt: '2026-12-09T06:00:00Z',
  metrics: {
    totalActive: 30,
    openCount: 10,
    inProgressCount: 7,
    unresolvedCount: 17,
    resolvedCount: 7,
    closedCount: 6,
    resolvedAndClosedCount: 13,
    criticalUnresolvedCount: 3,
    unassignedCount: 4,
    myAssignedActiveCount: null,
    overdueUnresolvedCount: 12,
    approachingSlaCount: 2,
    resolvedOnTimeCount: 11,
    resolvedLateCount: 2,
    slaComplianceRate: 84.6,
    avgResolutionHours: 4.9,
    demoRecordCount: 30,
    liveRecordCount: 0,
  },
  priorityDistribution: [
    { priority: 'critical', count: 4 },
    { priority: 'high', count: 9 },
    { priority: 'medium', count: 12 },
    { priority: 'low', count: 5 },
  ],
  categoryDistribution: [
    { category: 'network', count: 5 },
    { category: 'vpn', count: 5 },
  ],
  trends: [
    { period: '2026-12-01', created: 4, resolved: 1 },
    { period: '2026-12-02', created: 3, resolved: 2 },
  ],
  attentionQueue: [
    {
      id: 1,
      ticketNumber: 'INC-1001',
      title: 'Core switch Gi1/0/24 port flapping',
      priority: 'critical',
      status: 'in_progress',
      category: 'network',
      slaDueAt: '2026-12-01T12:00:00Z',
      assigneeName: 'Marcus Vance',
      isOverdue: true,
    },
  ],
  recentActivity: [
    {
      id: 10,
      incidentId: 1,
      ticketNumber: 'INC-1001',
      incidentTitle: 'Core switch Gi1/0/24 port flapping',
      actorName: 'Marcus Vance',
      action: 'status_changed',
      newValue: 'in_progress',
      createdAt: '2026-12-01T09:00:00Z',
    },
  ],
};

describe('DashboardPage & AnalyticsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Dashboard KPIs, date-range switching, and filtered incident links', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: ADMIN_USER, csrfToken: 'csrf-1' } });
      }
      if (target.startsWith('/api/dashboard/summary')) {
        return jsonResponse({ data: DASHBOARD_PAYLOAD });
      }
      throw new Error(`Unhandled fetch: ${target}`);
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <DashboardPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Welcome back, Priya Nair')).toBeInTheDocument();
    });

    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.getAllByText('84.6%').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/INC-1001 · Core switch Gi1\/0\/24 port flapping/i).length
    ).toBeGreaterThanOrEqual(1);

    // Clickable KPI links point to filtered incident views
    const openLink = screen.getByRole('link', { name: /Open Queue/i });
    expect(openLink).toHaveAttribute('href', '/incidents?status=open');

    // Date-range switch fetches new range
    await user.click(screen.getByRole('button', { name: 'Last 7 days' }));
    await waitFor(() => {
      const urls = fetchSpy.mock.calls.map(([u]) => String(u));
      expect(urls.some((u) => u.includes('/api/dashboard/summary?range=7d'))).toBe(true);
    });
  });

  it('displays loading, empty dataset, and error states safely on Dashboard', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: REQUESTER_USER, csrfToken: 'csrf-req' } });
      }
      if (target.startsWith('/api/dashboard/summary')) {
        return jsonResponse({
          data: {
            ...DASHBOARD_PAYLOAD,
            scope: 'personal',
            metrics: {
              ...DASHBOARD_PAYLOAD.metrics,
              totalActive: 0,
              openCount: 0,
              inProgressCount: 0,
              unresolvedCount: 0,
              resolvedAndClosedCount: 0,
              criticalUnresolvedCount: 0,
              overdueUnresolvedCount: 0,
              approachingSlaCount: 0,
              slaComplianceRate: null,
              avgResolutionHours: null,
            },
            trends: [],
            categoryDistribution: [],
            attentionQueue: [],
            recentActivity: [],
          },
        });
      }
      throw new Error(`Unhandled fetch: ${target}`);
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <DashboardPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Welcome back, Sophia Patel')).toBeInTheDocument();
    });
    expect(screen.getByText('My Active Incidents')).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Open Full Analytics' })).not.toBeInTheDocument();

    // Error state check
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: ADMIN_USER, csrfToken: 'csrf-1' } });
      }
      return jsonResponse({ error: { message: 'Analytics query failed' } }, 500);
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <DashboardPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Analytics query failed');
    });
  });

  it('renders AnalyticsPage charts and tables and navigates KPI filter into IncidentsPage', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.startsWith('/api/health')) {
        return jsonResponse({
          status: 'ok',
          service: 'resolvehub-api',
          database: { status: 'connected', phase: 4, engine: 'sqlite' },
        });
      }
      if (target === '/api/auth/me') {
        return jsonResponse({ data: { user: ADMIN_USER, csrfToken: 'csrf-1' } });
      }
      if (target.startsWith('/api/dashboard/summary')) {
        return jsonResponse({ data: DASHBOARD_PAYLOAD });
      }
      if (target.startsWith('/api/users')) {
        return jsonResponse({ data: [] });
      }
      if (target.startsWith('/api/incidents')) {
        return jsonResponse({
          data: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
        });
      }
      if (target.startsWith('/api/analytics/trends')) {
        return jsonResponse({
          data: { range: '30d', granularity: 'day', series: DASHBOARD_PAYLOAD.trends },
        });
      }
      if (target.startsWith('/api/analytics/distribution')) {
        return jsonResponse({
          data: {
            range: '30d',
            byPriority: DASHBOARD_PAYLOAD.priorityDistribution,
            byCategory: DASHBOARD_PAYLOAD.categoryDistribution,
            byStatus: [{ status: 'open', count: 10 }],
          },
        });
      }
      if (target.startsWith('/api/analytics/sla')) {
        return jsonResponse({
          data: {
            range: '30d',
            summary: {
              onTimeCount: 11,
              lateCount: 2,
              overdueUnresolvedCount: 12,
              approachingSlaCount: 2,
              slaComplianceRate: 84.6,
              avgResolutionHours: 4.9,
            },
            byPriority: [
              {
                priority: 'critical',
                total: 4,
                resolvedCount: 1,
                onTimeCount: 1,
                lateCount: 0,
                overdueUnresolvedCount: 3,
                complianceRate: 100,
                avgResolutionHours: 2.0,
              },
            ],
          },
        });
      }
      if (target.startsWith('/api/analytics/team-workload')) {
        return jsonResponse({
          data: {
            range: '30d',
            unassignedActiveCount: 4,
            unassignedCriticalCount: 0,
            agents: [
              {
                userId: 2,
                fullName: 'Marcus Vance',
                role: 'agent',
                department: 'Network Engineering',
                activeAssignedCount: 3,
                resolvedAssignedCount: 3,
                overdueAssignedCount: 2,
                totalAssignedCount: 6,
              },
            ],
          },
        });
      }
      throw new Error(`Unhandled fetch: ${target}`);
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/analytics']}>
        <AuthProvider>
          <AnalyticsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Incident Trends (Created vs. Resolved)')).toBeInTheDocument();
    });
    expect(screen.getByText('SLA Performance by Priority')).toBeInTheDocument();
    expect(screen.getByText('Support Team Workload')).toBeInTheDocument();
    expect(screen.getByText('Marcus Vance')).toBeInTheDocument();
    unmount();

    // Test navigating from Dashboard KPI card -> filtered IncidentsPage
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Open Queue/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('link', { name: /Open Queue/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Service Desk Incident Queue' })).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Status')).toHaveValue('open');
  });
});
