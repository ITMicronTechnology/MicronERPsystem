import { NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { isAdminRole, isCommercialRole } from '../api/types';
import { useMobileNav } from './useMobileNav';
import logo from '../assests/logo_red.png';
import {
  IcDashboard, IcPromise, IcCustomers, IcMail, IcTender,
  IcReading, IcBond, IcCart, IcCommission,
} from '../components/icons';
import { ReactNode } from 'react';

/* Leave + profile icons, matching the stroke style of components/icons. */
const navIcon: React.SVGProps<SVGSVGElement> = {
  width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
};
const IcLeave = () => (
  <svg {...navIcon}>
    <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 11h18" /><path d="M9 16l2 2 4-4" />
  </svg>
);
const IcProfile = () => (
  <svg {...navIcon}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
);

interface Item { to: string; label: string; icon: ReactNode; end?: boolean; }
const NAV: Item[] = [
  { to: '/procurement', label: 'Dashboard', icon: <IcDashboard />, end: true },
  { to: '/procurement/promise', label: 'Promise', icon: <IcPromise /> },
  { to: '/procurement/key-customers', label: 'Key Customers', icon: <IcCustomers /> },
  { to: '/procurement/email-post', label: 'Email & Post', icon: <IcMail /> },
  { to: '/procurement/tenders', label: 'Tender Management', icon: <IcTender /> },
  { to: '/procurement/tender-readings', label: 'Tender Reading', icon: <IcReading /> },
  { to: '/procurement/bonds', label: 'Bid Bonds', icon: <IcBond /> },
  { to: '/procurement/pos', label: 'Purchase Orders', icon: <IcCart /> },
  { to: '/procurement/commissions', label: 'Sales Commission', icon: <IcCommission /> },
  { to: '/procurement/stock', label: 'Stock', icon: <IcCart /> },
  { to: '/procurement/leaves', label: 'My Leaves', icon: <IcLeave /> },
  { to: '/procurement/profile', label: 'My Profile', icon: <IcProfile /> },
];

const TITLES: Record<string, [string, string]> = {
  '/procurement': ['Dashboard', 'Procurement & sales overview'],
  '/procurement/promise': ['Promise', 'Sourcing & costing register'],
  '/procurement/key-customers': ['Key Customers', 'Key customer quotations'],
  '/procurement/email-post': ['Email & Post', 'Email and post quotations'],
  '/procurement/tenders': ['Tender Management', 'Tender bids and outcomes'],
  '/procurement/tender-readings': ['Tender Reading', 'Competitor bid readings'],
  '/procurement/bonds': ['Bid Bonds', 'Bond register and status'],
  '/procurement/pos': ['Purchase Order Summary', 'Customer orders received'],
  '/procurement/commissions': ['Sales Commission', 'Sales-person commissions'],
  '/procurement/stock': ['Stock', 'Stock details and stock history — read only'],
  '/procurement/leaves': ['My Leaves', 'Apply for leave and track your requests'],
  '/procurement/profile': ['My Profile', 'Your employee record'],
};

/**
 * One shared portal for Procurement AND Sales. Both PROCUREMENT_OFFICER and
 * SALES_OFFICER (and admins previewing) log into this same interface — their
 * name and department are shown; nobody else gets in.
 */
export default function CommercialLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();

  if (!isCommercialRole(user?.role) && !isAdminRole(user?.role)) return <Navigate to="/" replace />;

  const [title, sub] = TITLES[pathname] ?? ['Procurement', ''];
  const dept = user?.department || (user?.role ? user.role.replace(/_/g, ' ') : 'Commercial');
  const initials = (user?.fullName ?? 'U').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const img = (user as { image?: string | null } | null)?.image;

  const handleLogout = () => { if (window.confirm('Are you sure you want to log out?')) logout(); };

  return (
    <div className="shell">
      <div className={`sidebar-backdrop ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">
          <span aria-hidden>&times;</span>
        </button>
        <div className="brand">
          <div className="brand-mark">
            <img src={logo} alt="Logo" className="brand-logo" width="24" height="24" />
          </div>
          <div>
            <div className="brand-name">MICRON ERP</div>
            <div className="brand-sub">PROCUREMENT &amp; SALES</div>
          </div>
        </div>
        <span className="portal-tag" style={{ background: 'rgba(192,20,44,.22)', color: '#F1A7A3' }}>
          {isAdminRole(user?.role) ? 'ADMIN PREVIEW' : dept.toUpperCase()}
        </span>
        <nav className="nav">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              {n.icon}<span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="row">
            {img
              ? <img src={img} alt={user?.fullName ?? 'Profile'} className="avatar" style={{ objectFit: 'cover' }} />
              : <div className="avatar" style={{ background: 'var(--accent)' }}>{initials}</div>}
            <div>
              <b>{user?.fullName}</b>
              <span>{dept}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>Log out</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button className="hamburger" onClick={() => setOpen(true)} aria-label="Open menu"><span /></button>
            <div style={{ minWidth: 0 }}>
              <h1>{title}</h1>
              <div className="sub">{sub}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="chip">{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
            <div className="tb-user">
              <div className="who">
                <b>{user?.fullName}</b>
                <span>{dept}</span>
              </div>
              {img
                ? <img src={img} alt={user?.fullName ?? 'Profile'} className="avatar" style={{ objectFit: 'cover' }} />
                : <div className="avatar" style={{ background: 'var(--accent)' }}>{initials}</div>}
            </div>
          </div>
        </header>
        <div className="content"><Outlet /></div>
      </div>
    </div>
  );
}
