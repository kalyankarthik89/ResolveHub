import { render, screen, waitFor } from '@testing-library/react';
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

describe('ResolveHub Authentication, Protected Routes & Role-Aware Shell', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users to LoginPage and supports sign-in and logout', async () => {
    const user = userEvent.setup();
    let currentUser = null;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      const target = String(url);
      const method = options.method || 'GET';

      if (target.startsWith('/api/health')) {
        return jsonResponse({
          status: 'ok',
          service: 'resolvehub-api',
          environment: 'test',
          timestamp: '2026-12-09T06:00:00Z',
          uptimeSeconds: 1.5,
          database: { status: 'connected', phase: 3, engine: 'sqlite', foreignKeys: true },
        });
      }
      if (target === '/api/auth/me') {
        if (!currentUser) {
          return jsonResponse({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } }, 401);
        }
        return jsonResponse({ data: { user: currentUser, csrfToken: 'csrf-123' } });
      }
      if (target === '/api/auth/login' && method === 'POST') {
        currentUser = {
          id: 1,
          fullName: 'Priya Nair',
          email: 'priya.nair@resolvehub.demo',
          role: 'admin',
        };
        return jsonResponse({ data: { user: currentUser, csrfToken: 'csrf-123' } });
      }
      if (target === '/api/auth/logout' && method === 'POST') {
        currentUser = null;
        return jsonResponse({ data: { loggedOut: true } });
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
      throw new Error(`Unhandled fetch: ${method} ${target}`);
    });

    render(
      <MemoryRouter initialEntries={['/incidents']}>
        <AppRoutes />
      </MemoryRouter>
    );

    // Redirected to login page
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Sign in to your workspace' })).toBeInTheDocument();
    });

    // Show/hide password toggle works
    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    // Submit login
    await user.type(screen.getByLabelText('Email Address'), 'priya.nair@resolvehub.demo');
    await user.type(passwordInput, 'UnitTest#MockPass2026');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    // Navigates into authenticated Incident Management view
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Service Desk Incident Queue' })
      ).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: 'Team Directory' })).toBeInTheDocument();

    // Open profile dropdown and sign out
    await user.click(screen.getByRole('button', { name: 'User profile menu' }));
    await user.click(screen.getByRole('menuitem', { name: /Sign Out/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Sign in to your workspace' })).toBeInTheDocument();
    });
  });

  it('hides admin/agent links from requester and blocks direct navigation to /team', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      if (target.startsWith('/api/health')) {
        return jsonResponse({
          status: 'ok',
          service: 'resolvehub-api',
          environment: 'test',
          timestamp: '2026-12-09T06:00:00Z',
          uptimeSeconds: 1.5,
          database: { status: 'connected', phase: 3, engine: 'sqlite', foreignKeys: true },
        });
      }
      if (target === '/api/auth/me') {
        return jsonResponse({
          data: {
            user: {
              id: 8,
              fullName: 'Sophia Patel',
              email: 'sophia.patel@resolvehub.demo',
              role: 'requester',
            },
            csrfToken: 'csrf-req',
          },
        });
      }
      throw new Error(`Unhandled fetch: ${target}`);
    });

    render(
      <MemoryRouter initialEntries={['/team']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'You do not have permission to view this page' })
      ).toBeInTheDocument();
    });

    expect(screen.queryByRole('link', { name: 'Team Directory' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument();
  });

  it('displays server invalid-credential errors and redirects on 401 session expiration', async () => {
    const user = userEvent.setup();
    let sessionValid = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options = {}) => {
      const target = String(url);
      const method = options.method || 'GET';

      if (target.startsWith('/api/health')) {
        return jsonResponse({
          status: 'ok',
          service: 'resolvehub-api',
          database: { status: 'connected', phase: 4, engine: 'sqlite' },
        });
      }
      if (target === '/api/auth/me') {
        if (!sessionValid) {
          return jsonResponse({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } }, 401);
        }
        return jsonResponse({
          data: {
            user: { id: 1, fullName: 'Priya Nair', email: 'priya.nair@resolvehub.demo', role: 'admin' },
            csrfToken: 'csrf-123',
          },
        });
      }
      if (target === '/api/auth/login' && method === 'POST') {
        const body = JSON.parse(options.body);
        if (body.password !== 'UnitTest#MockPass2026') {
          return jsonResponse({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } }, 401);
        }
        sessionValid = true;
        return jsonResponse({
          data: {
            user: { id: 1, fullName: 'Priya Nair', email: 'priya.nair@resolvehub.demo', role: 'admin' },
            csrfToken: 'csrf-123',
          },
        });
      }
      if (target.startsWith('/api/dashboard/summary')) {
        // Simulate session expired mid-session
        sessionValid = false;
        return jsonResponse({ error: { code: 'UNAUTHENTICATED', message: 'Session expired.' } }, 401);
      }
      throw new Error(`Unhandled fetch: ${method} ${target}`);
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Sign in to your workspace' })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText('Email Address'), 'priya.nair@resolvehub.demo');
    await user.type(screen.getByLabelText('Password'), 'WrongPass#123');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
    });

    // Now log in with valid test credentials -> Dashboard hits 401 -> redirects to /login with expiry notice
    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'UnitTest#MockPass2026');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Your session has expired or was invalidated. Please sign in again.'
      );
    });
  });
});
