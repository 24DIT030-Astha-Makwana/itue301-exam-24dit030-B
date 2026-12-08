import { CalendarPlus, ClipboardList, LogOut, Stethoscope } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getDefaultRouteForRole, useAuth } from '../context/AuthContext.jsx';
import BrandLogo from './BrandLogo.jsx';

function NavBar() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const displayName = user?.name || user?.email?.split('@')[0] || 'MediSlot user';
  const homeRoute = getDefaultRouteForRole(role);

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  const navItems = role === 'doctor'
    ? [{ to: '/doctor', label: 'Doctor panel', icon: Stethoscope, end: true }]
    : [
      { to: '/book', label: 'Book appointment', icon: CalendarPlus, end: true },
      { to: '/my-appointments', label: 'My appointments', icon: ClipboardList, end: true },
    ];

  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <BrandLogo to={homeRoute} />
        <p className="sidebar-tagline">Your Health, Your Time.</p>
      </div>

      <p className="sidebar-section-label">Workspace</p>
      <nav aria-label="Primary" className="sidebar-nav">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            className={({ isActive }) => `sidebar-link${isActive ? ' sidebar-link-active' : ''}`}
            end={end}
            key={to}
            to={to}
          >
            <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-spacer" />
      <div className="sidebar-profile">
        <div className="profile-avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</div>
        <div className="profile-copy">
          <strong title={displayName}>{displayName}</strong>
          <span>{role === 'doctor' ? 'Doctor account' : 'Patient account'}</span>
        </div>
        <button aria-label="Log out" className="icon-button logout-button" onClick={handleLogout} title="Log out" type="button">
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}

export default NavBar;
