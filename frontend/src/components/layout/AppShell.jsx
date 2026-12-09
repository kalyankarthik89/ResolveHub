import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import './AppShell.css';

const ROUTE_META = {
  '/': {
    title: 'Service Desk Overview',
    subtitle: 'Operational KPIs, SLA health, and live SQLite incident activity',
    crumb: null,
  },
  '/incidents': {
    title: 'Incident Management',
    subtitle: 'Live SQLite ticket lifecycle, triage, and audit history',
    crumb: 'Incidents',
  },
  '/analytics': {
    title: 'Operational Analytics',
    subtitle: 'Database-driven incident trends, SLA compliance, and team workload',
    crumb: 'Analytics',
  },
  '/team': {
    title: 'Team Directory',
    subtitle: 'Role-based access control and user account management',
    crumb: 'Team Directory',
  },
  '/settings': {
    title: 'System Settings',
    subtitle: 'Account security, password management, and API diagnostics',
    crumb: 'Settings',
  },
};

export function AppShell({ healthState, onRefreshHealth }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const meta = ROUTE_META[location.pathname] || ROUTE_META['/'];

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarOpen]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="app-shell__main">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          isSidebarOpen={isSidebarOpen}
          onMenuOpen={() => setIsSidebarOpen(true)}
          healthState={healthState}
        />

        <main id="main-content" className="app-shell__content">
          {meta.crumb && (
            <nav className="breadcrumb-bar" aria-label="Breadcrumb" style={{ marginBottom: '12px' }}>
              <Link to="/">Dashboard</Link>
              <ChevronRight size={13} aria-hidden="true" />
              <span aria-current="page" style={{ color: 'var(--color-slate-700)', fontWeight: 500 }}>
                {meta.crumb}
              </span>
            </nav>
          )}
          <Outlet context={{ healthState, onRefreshHealth }} />
        </main>
      </div>
    </div>
  );
}
