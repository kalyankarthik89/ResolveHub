import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../ui/StatusBadge';
import './Header.css';

function getHealthBadge(healthState) {
  if (healthState.status === 'connected') {
    return { variant: 'success', label: 'API Connected' };
  }
  if (healthState.status === 'error') {
    return { variant: 'danger', label: 'API Unavailable' };
  }
  return { variant: 'neutral', label: 'Checking API' };
}

function getInitials(fullName = '') {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

const ROLE_LABELS = {
  admin: 'Administrator',
  agent: 'Support Agent',
  requester: 'Requester',
};

export function Header({ title, subtitle, isSidebarOpen, onMenuOpen, healthState }) {
  const badge = getHealthBadge(healthState);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="header">
      <div className="header__left">
        <button
          type="button"
          className="header__menu-btn"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
          aria-expanded={isSidebarOpen}
          aria-controls="primary-sidebar"
        >
          <Menu size={18} />
        </button>
        <div className="header__title-group">
          <h1 className="header__title">{title}</h1>
          {subtitle && <p className="header__subtitle">{subtitle}</p>}
        </div>
      </div>

      <div className="header__right">
        <StatusBadge variant={badge.variant} showDot>
          {badge.label}
        </StatusBadge>

        {user && (
          <div className="user-menu" ref={menuRef}>
            <button
              type="button"
              className="user-menu__trigger"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="User profile menu"
            >
              <span className="user-menu__avatar" aria-hidden="true">
                {getInitials(user.fullName)}
              </span>
              <span className="user-menu__name">{user.fullName}</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="user-menu__dropdown" role="menu">
                <div className="user-menu__summary">
                  <div className="user-menu__summary-name">{user.fullName}</div>
                  <div className="user-menu__summary-email">{user.email}</div>
                  <div style={{ marginTop: '6px' }}>
                    <StatusBadge variant="info">
                      {ROLE_LABELS[user.role] || user.role}
                    </StatusBadge>
                  </div>
                </div>

                <div className="user-menu__items">
                  <button
                    type="button"
                    role="menuitem"
                    className="user-menu__item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/settings');
                    }}
                  >
                    <Settings size={15} aria-hidden="true" />
                    Account &amp; Security
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="user-menu__item user-menu__item--danger"
                    onClick={handleLogout}
                  >
                    <LogOut size={15} aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
