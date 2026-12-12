import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Sidebar.css';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: ['admin', 'agent', 'requester'] },
  { to: '/incidents', label: 'Incidents', icon: Ticket, roles: ['admin', 'agent', 'requester'] },
  { to: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen, roles: ['admin', 'agent', 'requester'] },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['admin', 'agent'] },
  { to: '/team', label: 'Team Directory', icon: Users, roles: ['admin', 'agent'] },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['admin', 'agent', 'requester'] },
];

export function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'sidebar-backdrop--visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="primary-sidebar"
        className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}
        aria-label="Primary Navigation"
      >
        <div className="sidebar__brand">
          <NavLink to="/" className="sidebar__brand-link" onClick={onClose}>
            <span className="sidebar__logo" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
            <span>
              <span className="sidebar__brand-name">ResolveHub</span>
              <span className="sidebar__brand-tag">IT Service Desk</span>
            </span>
          </NavLink>
          <button
            type="button"
            className="sidebar__close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav">
          <p className="sidebar__section-label">Service Operations</p>
          <ul className="sidebar__list">
            {visibleItems.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                  }
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar__footer">
          <span>Enterprise ITSM</span>
          <span className="sidebar__phase-pill">M365 Lab</span>
        </div>
      </aside>
    </>
  );
}
