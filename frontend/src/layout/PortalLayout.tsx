import { isAdminRole, isCommercialRole, isStoreRole } from '../api/types';
import { NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useMobileNav } from './useMobileNav';
import logo from "../assests/logo_red.png"; // adjust the path if needed
import { ReactNode } from 'react';

const TITLES: Record<string, [string, string]> = {
  '/': ['My Dashboard', ''],
  '/jobs': ['Job Portal', ''],
  '/my-jobs': ['My Jobs', ''],
  '/products': ['Product', ''],
  '/log-works': ['Log Works', ''],
  '/stock-requests': ['Stock Requests', ''],
  '/profile': ['My Profile', '']
};

/* ---------- Sidebar nav icons (lucide-style, 18x18, stroke) ---------- */
const iconProps = {
  width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const
};

const IcDashboard = () => (
  <svg {...iconProps}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
);
const IcJobPortal = () => (
  <svg {...iconProps}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M3 12h18" /></svg>
);
const IcMyJobs = () => (
  <svg {...iconProps}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 12l2 2 4-4" /></svg>
);
const IcProduct = () => (
  <svg {...iconProps}><path d="M21 8l-9-5-9 5 9 5 9-5z" /><path d="M3 8v8l9 5 9-5V8" /><path d="M12 13v8" /></svg>
);
const IcLogWorks = () => (
  <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M9 13h6" /><path d="M9 17h6" /></svg>
);
const IcStockRequest = () => (
  <svg {...iconProps}><path d="M20 7l-8-4-8 4 8 4 8-4z" /><path d="M4 7v10l8 4 8-4V7" /><path d="M12 11v10" /><path d="M9 3.5L16 7.5" /></svg>
);
const IcProfile = () => (
  <svg {...iconProps}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
);

interface NavItem { to: string; label: string; icon: ReactNode; end?: boolean; }
const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: <IcDashboard />, end: true },
  { to: '/jobs', label: 'Job Portal', icon: <IcJobPortal /> },
  { to: '/my-jobs', label: 'My Jobs', icon: <IcMyJobs /> },
  { to: '/products', label: 'Product', icon: <IcProduct /> },
  { to: '/log-works', label: 'Log Works', icon: <IcLogWorks /> },
  { to: '/stock-requests', label: 'Stock Requests', icon: <IcStockRequest /> },
  { to: '/profile', label: 'My Profile', icon: <IcProfile /> },
];

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();

  if (isAdminRole(user?.role)) return <Navigate to="/admin" replace />;
  if (isStoreRole(user?.role)) return <Navigate to="/store" replace />;
  if (isCommercialRole(user?.role)) return <Navigate to="/procurement" replace />;

  const [title, sub] = TITLES[pathname] ?? ['Micron ERP', ''];
  const initials = (user?.fullName ?? 'U')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  // Logout confirmation
  const handleLogout = () => {
    const confirmLogout = window.confirm(
      "Are you sure you want to log out?"
    );

    if (confirmLogout) {
      logout();
    }
  };

  return (
    <div className="shell">
      <div
        className={`sidebar-backdrop ${open ? 'show' : ''}`}
        onClick={() => setOpen(false)}
      />

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <button
          className="sidebar-close"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        >
          ✕
        </button>

        <div className="brand">
          <div className="brand-mark">
            <img
              src={logo}
              alt="Logo"
              className="brand-logo"
              width="24"
              height="24"
            />
          </div>

          <div>
            <div className="brand-name">MICRON ERP</div>
            <div className="brand-sub">SERVICE MANAGEMENT</div>
          </div>
        </div>

        <span className="portal-tag">EMPLOYEE PORTAL</span>

        <nav className="nav">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.end} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {n.icon}<span>{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="row">
            {(user as any)?.image ? (
              <img
                src={(user as any).image}
                alt={user?.fullName ?? 'Profile'}
                className="avatar"
                style={{
                  objectFit: 'cover',
                  borderRadius: '50%'
                }}
              />
            ) : (
              <div className="avatar">{initials}</div>
            )}

            <div>
              <b>{user?.fullName}</b>
              <span>{user?.designation ?? user?.role}</span>
            </div>
          </div>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              minWidth: 0
            }}
          >
            <button
              className="hamburger"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <span />
            </button>

            <div style={{ minWidth: 0 }}>
              <h1>{title}</h1>
              <div className="sub">{sub}</div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12
            }}
          >
            <span className="chip">
              {new Date().toLocaleDateString('en-GB', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              })}
            </span>

            {(user as any)?.image ? (
              <img
                src={(user as any).image}
                alt={user?.fullName ?? 'Profile'}
                className="avatar"
                style={{
                  objectFit: 'cover',
                  borderRadius: '50%'
                }}
              />
            ) : (
              <div className="avatar">{initials}</div>
            )}
          </div>
        </header>

        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}