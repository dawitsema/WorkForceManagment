import { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/users', label: 'Users' },
  { to: '/audits', label: 'Audit Logs' },
  { to: '/profile', label: 'Profile' },
];

export const Layout = ({ children }: { children: ReactNode }) => {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar__brand">
          <span className="sidebar__logo">WF</span>
          <div>
            <p>WorkForce</p>
            <small>Access Control</small>
          </div>
        </div>
        <nav className="sidebar__nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__footer">
          <p>{user?.firstName} {user?.lastName}</p>
          <small>{user?.roles?.map((role) => role.name).join(', ') || 'Standard User'}</small>
          <button className="ghost-btn mt-2" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div>
            <p className="muted">Environment</p>
            <strong>{import.meta.env.MODE}</strong>
          </div>
          <div className="topbar__badges">
            <span className="badge">MAC</span>
            <span className="badge">DAC</span>
            <span className="badge">RBAC</span>
            <span className="badge">ABAC</span>
          </div>
        </header>
        <section className="view-container">
          {children}
        </section>
      </main>
    </div>
  );
};

