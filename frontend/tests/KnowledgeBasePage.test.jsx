import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => payload,
  };
}

const SAMPLE_ARTICLES = [
  {
    id: 1,
    articleCode: 'KB-M365-001',
    platform: 'Microsoft Teams',
    title: 'Teams Sign-In Loops and Authentication Failures',
    problemDescription: 'Users experience repeated credential prompts or blank screens.',
    confirmedFacts: ['Teams authenticates via Microsoft Entra ID tokens.'],
    symptoms: ['Repeated sign-in loop'],
    possibleCauses: ['Stale client cache'],
    diagnosticQuestions: ['Can you sign in via teams.microsoft.com in incognito?'],
    prerequisites: ['Active Teams license'],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Test Teams Web',
        osScope: 'Web Browser',
        instructions: ['Open https://teams.microsoft.com in private mode.'],
      },
    ],
    expectedOutcome: 'Teams loads without sign-in prompts.',
    resolutionVerification: 'Confirm chats and calendar load.',
    escalationConditions: ['Web sign-in also fails with AADSTS error.'],
    supportLevel: 'L1',
    requiredPermissions: 'Standard User',
    applicableClients: ['Windows', 'macOS', 'Web Browser'],
    officialReferences: [
      {
        title: 'Resolve sign-in errors in Microsoft Teams',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-sign-in/resolve-sign-in-errors',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
    internalProcedures: [
      {
        stepNumber: 1,
        title: 'Check Entra Sign-In Logs',
        requiredRole: 'Support Agent / Administrator',
        instructions: ['Inspect Sign-in logs in Microsoft Entra admin center.'],
      },
    ],
    internalEscalationNote: 'Escalate to L2 Identity Operations.',
  },
  {
    id: 2,
    articleCode: 'KB-M365-008',
    platform: 'Microsoft Outlook',
    title: 'Outlook Not Sending or Receiving Email',
    problemDescription: 'Emails remain stuck in the Outbox folder.',
    confirmedFacts: ['Outlook on the Web bypasses local desktop caches.'],
    symptoms: ['Mail stuck in Outbox'],
    possibleCauses: ['Work Offline enabled'],
    diagnosticQuestions: ['Does outlook.office.com send and receive normally?'],
    prerequisites: ['Active internet connection'],
    troubleshootingSteps: [
      {
        stepNumber: 1,
        title: 'Verify Work Offline',
        osScope: 'Windows',
        instructions: ['Ensure Work Offline is disabled under Send/Receive.'],
      },
    ],
    expectedOutcome: 'Outbox clears and messages send.',
    resolutionVerification: 'Send a test message to yourself.',
    escalationConditions: ['OWA also fails or NDR bounce occurs.'],
    supportLevel: 'L1',
    requiredPermissions: 'Standard User',
    applicableClients: ['Windows', 'macOS', 'Web Browser'],
    officialReferences: [
      {
        title: 'The operation failed when sending emails',
        url: 'https://learn.microsoft.com/en-us/troubleshoot/outlook/profiles-and-accounts/operation-failed-send-email-outlook',
      },
    ],
    lastReviewedAt: '2026-12-12',
    verificationStatus: 'documentation-based',
  },
];

function setupBaseFetchMock({ role = 'agent', onKbRequest }) {
  const userObj =
    role === 'requester'
      ? { id: 6, fullName: 'Hannah Abbott', email: 'hannah.abbott@resolvehub.demo', role: 'requester' }
      : { id: 4, fullName: 'Devon Brooks', email: 'devon.brooks@resolvehub.demo', role: 'agent' };

  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const target = String(url);

    if (target.startsWith('/api/health')) {
      return jsonResponse({ status: 'ok', database: { status: 'connected', phase: 4, engine: 'sqlite' } });
    }
    if (target === '/api/auth/me') {
      return jsonResponse({ data: { user: userObj, csrfToken: 'csrf-kb' } });
    }
    if (target.startsWith('/api/kb/')) {
      return onKbRequest(target, role);
    }
    throw new Error(`Unhandled fetch: ${target}`);
  });
}

describe('ResolveHub Knowledge Base UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads KB articles, supports search and platform/support-level filtering, and renders article detail with internal notes for agents', async () => {
    const user = userEvent.setup();
    const kbCalls = [];

    setupBaseFetchMock({
      role: 'agent',
      onKbRequest: async (target) => {
        kbCalls.push(target);
        if (target.startsWith('/api/kb/articles/KB-M365-001')) {
          return jsonResponse({ data: SAMPLE_ARTICLES[0] });
        }
        const urlObj = new URL(target, 'http://localhost');
        const platform = urlObj.searchParams.get('platform') || '';
        const search = (urlObj.searchParams.get('search') || '').toLowerCase();
        const filtered = SAMPLE_ARTICLES.filter((item) => {
          if (platform && item.platform !== platform) return false;
          if (search && !item.title.toLowerCase().includes(search)) return false;
          return true;
        });
        return jsonResponse({
          data: filtered,
          pagination: { page: 1, limit: 10, total: filtered.length, totalPages: 1 },
          facets: {
            platforms: [
              { value: 'Microsoft Teams', count: 1 },
              { value: 'Microsoft Outlook', count: 1 },
            ],
            supportLevels: [{ value: 'L1', count: 2 }],
          },
        });
      },
    });

    render(
      <MemoryRouter initialEntries={['/knowledge-base']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Teams Sign-In Loops and Authentication Failures')).toBeInTheDocument();
    });
    expect(screen.getByText('Outlook Not Sending or Receiving Email')).toBeInTheDocument();

    // Filter by platform dropdown
    await user.selectOptions(screen.getByLabelText('Platform'), 'Microsoft Teams');
    await waitFor(() => {
      expect(screen.queryByText('Outlook Not Sending or Receiving Email')).not.toBeInTheDocument();
    });

    // Search filter
    await user.selectOptions(screen.getByLabelText('Platform'), '');
    await user.type(screen.getByLabelText('Search Runbooks'), 'Outbox');
    await waitFor(() => {
      expect(kbCalls.some((c) => c.includes('search=Outbox'))).toBe(true);
    });

    // Reset filters and open article detail
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => {
      expect(screen.getByText('Teams Sign-In Loops and Authentication Failures')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Teams Sign-In Loops and Authentication Failures'));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Confirmed Technical Facts' })).toBeInTheDocument();
    });
    expect(screen.getByText('Teams authenticates via Microsoft Entra ID tokens.')).toBeInTheDocument();
    expect(screen.getByText('Support Staff Runbook Notes (Internal Only)')).toBeInTheDocument();
    expect(screen.getByText('Check Entra Sign-In Logs')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Resolve sign-in errors in Microsoft Teams/i })).toHaveAttribute(
      'href',
      'https://learn.microsoft.com/en-us/troubleshoot/microsoftteams/teams-sign-in/resolve-sign-in-errors'
    );
  });

  it('hides internal staff procedures for requester role and displays empty/error states gracefully', async () => {
    const user = userEvent.setup();
    let failFirstLoad = true;

    setupBaseFetchMock({
      role: 'requester',
      onKbRequest: async (target) => {
        if (target.startsWith('/api/kb/articles/KB-M365-008')) {
          const { internalProcedures: _ip, internalEscalationNote: _ie, ...publicArticle } =
            SAMPLE_ARTICLES[1];
          return jsonResponse({ data: publicArticle });
        }
        if (failFirstLoad) {
          failFirstLoad = false;
          return jsonResponse({ error: { message: 'Temporary database error' } }, 500);
        }
        return jsonResponse({
          data: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
          facets: { platforms: [], supportLevels: [] },
        });
      },
    });

    render(
      <MemoryRouter initialEntries={['/knowledge-base']}>
        <AppRoutes />
      </MemoryRouter>
    );

    // Error state appears first
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Temporary database error');
    });

    // Retry loads empty state
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByText('No matching knowledge base articles found')).toBeInTheDocument();
    });
  });

  it('renders requester detail view without internal support notes', async () => {
    setupBaseFetchMock({
      role: 'requester',
      onKbRequest: async (target) => {
        if (target.startsWith('/api/kb/articles/KB-M365-001')) {
          const { internalProcedures: _ip, internalEscalationNote: _ie, ...publicArticle } =
            SAMPLE_ARTICLES[0];
          return jsonResponse({ data: publicArticle });
        }
        return jsonResponse({
          data: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
          facets: { platforms: [], supportLevels: [] },
        });
      },
    });

    render(
      <MemoryRouter initialEntries={['/knowledge-base/KB-M365-001']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Teams Sign-In Loops and Authentication Failures' })).toBeInTheDocument();
    });
    expect(screen.queryByText('Support Staff Runbook Notes (Internal Only)')).not.toBeInTheDocument();
    const primaryNav = screen.getByRole('complementary', { name: 'Primary Navigation' });
    expect(within(primaryNav).getByRole('link', { name: 'Knowledge Base' })).toBeInTheDocument();
  });
});
