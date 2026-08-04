import { NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useState, ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { isAdminRole } from '../api/types';
import { useMobileNav } from './useMobileNav';
import logo from "../assests/logo_red.png"; // adjust the path if needed
/**
 * A collapsible sidebar section. The header toggles the group open/closed.
 * `paths` lists the route prefixes this group owns; if the current page is one
 * of them the group starts open (so you always see where you are).
 */
function NavGroup({ label, paths, pathname, children }: {
  label: string; paths: string[]; pathname: string; children: ReactNode;
}) {
  const containsActive = paths.some(p =>
    p.endsWith('$') ? pathname === p.slice(0, -1) : pathname.startsWith(p));
  const [open, setOpen] = useState(containsActive);
  return (
    <div className={`nav-group ${open ? 'open' : ''}`}>
      <button type="button" className="nav-group-head" onClick={() => setOpen(o => !o)}>
        <span>{label}</span>
        <span className="nav-caret" aria-hidden>▸</span>
      </button>
      <div className="nav-group-body">{children}</div>
    </div>
  );
}

const TITLES: Record<string, [string, string]> = {
  '/admin':                  ['Admin Dashboard', 'System overview and employee performance'],
  '/admin/jobs':             ['Jobs', 'Create, assign, edit and track all jobs'],
  '/admin/employees':        ['Employees', 'Manage employees, departments and logins'],
  '/admin/clients':          ['Clients', 'Client registry and contacts'],
  '/admin/suppliers':        ['Suppliers', 'Supplier registry'],
  '/admin/items':            ['Items', 'Inventory — search, add and history'],
  '/admin/cm':               ['Customer Management', 'Intake → Diagnosis → Repair & QC → Delivery'],
  '/admin/cm/intakes':       ['Product Intake', 'Product acceptance forms — units received from customers'],
  '/admin/cm/diagnoses':     ['Diagnosis & Repair', 'Internal technical verification, repair report & QC'],
  '/admin/cm/deliveries':    ['Delivery & Acceptance', 'Product release and customer acceptance records'],
  '/admin/cm/installations': ['Installation Job Sheets', 'New installation / product repair job sheets'],
  '/admin/sys/departments':  ['Departments', 'Company departments'],
  '/admin/sys/roles':        ['Roles', 'Access roles used across the ERP'],
  '/admin/sys/users':        ['Users', 'Login accounts and their roles'],
  '/admin/inv':              ['Inventory Overview', 'Stock dashboard, low-stock alerts and recent movements'],
  '/admin/inv/categories':   ['Categories', 'Product categories'],
  '/admin/inv/brands':       ['Brands', 'Product brands'],
  '/admin/inv/types':        ['Product Types', 'Product types (laptop, printer, CCTV…)'],
  '/admin/inv/items':        ['Items', 'Product catalog with pricing and reorder levels'],
  '/admin/inv/warehouses':   ['Warehouses', 'Stock locations'],
  '/admin/inv/stock':        ['Stock', 'Live stock by item and warehouse'],
  '/admin/inv/move':         ['Stock Movements', 'Goods in, goods out, adjustments and transfers'],
  '/admin/inv/serials':      ['Serial Lookup', 'Find and track individual serialized units'],
  '/admin/inv/movements':    ['Movement Log', 'Full stock transaction audit trail'],
};

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();

  if (!isAdminRole(user?.role)) return <Navigate to="/" replace />;
  const isSysAdmin = user?.role === 'SYSTEM_ADMIN';

  const poDetail = /^\/admin\/proc\/pos\/[^/]+$/.test(pathname);
  const soDetail = /^\/admin\/sales\/orders\/[^/]+$/.test(pathname);
  const invDetail = /^\/admin\/sales\/invoices\/[^/]+$/.test(pathname);
  const [title, sub] = TITLES[pathname]
    ?? (poDetail ? ['Purchase Order', 'Order detail and goods receiving']
      : soDetail ? ['Sales Order', 'Order detail and invoicing']
      : invDetail ? ['Invoice', 'Invoice detail and payments']
      : /^\/admin\/service\/requests\/[^/]+$/.test(pathname) ? ['Service Request', 'Request detail and tickets']
      : /^\/admin\/service\/tickets\/[^/]+$/.test(pathname) ? ['Service Ticket', 'Diagnosis, parts, reports and status']
      : ['Admin', '']);
  const initials = (user?.fullName ?? 'A').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="shell">
      <div className={`sidebar-backdrop ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">✕</button>
        <div className="brand">
                  <div className="brand-mark">
                     <img src={logo} alt="Logo" className="brand-logo" width="24" height="24" />
                  </div>
                  <div>
                    <div className="brand-name">MICRON ERP</div>
                    <div className="brand-sub">SERVICE MANAGEMENT</div>
                  </div>
         </div>
        <span className="portal-tag" style={isSysAdmin
          ? { background: 'rgba(179,49,43,.25)', color: '#F1A7A3' }
          : { background: 'rgba(255,255,255,.12)', color: '#D0D0D0' }}>
          {isSysAdmin ? 'SYSTEM ADMIN' : 'ADMIN PORTAL'}
        </span>
        <nav className="nav">
          <NavGroup label="MAIN" paths={['/admin$', '/admin/jobs', '/admin/employees', '/admin/clients', '/admin/suppliers', '/admin/items']} pathname={pathname}>
            <NavLink to="/admin" end>Dashboard</NavLink>
            <NavLink to="/admin/jobs">Jobs</NavLink>
            <NavLink to="/admin/employees">Employees</NavLink>
            <NavLink to="/admin/clients">Clients</NavLink>
            <NavLink to="/admin/suppliers">Suppliers</NavLink>
            <NavLink to="/admin/items">Items</NavLink>
          </NavGroup>

          <NavGroup label="CUSTOMER MANAGEMENT" paths={['/admin/cm']} pathname={pathname}>
            <NavLink to="/admin/cm" end>Overview</NavLink>
            <NavLink to="/admin/cm/intakes">Product Intake</NavLink>
            <NavLink to="/admin/cm/diagnoses">Diagnosis &amp; Repair</NavLink>
            <NavLink to="/admin/cm/deliveries">Delivery &amp; Acceptance</NavLink>
            <NavLink to="/admin/cm/installations">Installation Job Sheets</NavLink>
          </NavGroup>

          <NavGroup label="INVENTORY" paths={['/admin/inv']} pathname={pathname}>
            <NavLink to="/admin/inv" end>Overview</NavLink>
            <NavLink to="/admin/inv/items">Items</NavLink>
            <NavLink to="/admin/inv/stock">Stock</NavLink>
            <NavLink to="/admin/inv/move">Stock Movements</NavLink>
            <NavLink to="/admin/inv/serials">Serial Lookup</NavLink>
            <NavLink to="/admin/inv/categories">Categories</NavLink>
            <NavLink to="/admin/inv/brands">Brands</NavLink>
            <NavLink to="/admin/inv/types">Product Types</NavLink>
            <NavLink to="/admin/inv/warehouses">Warehouses</NavLink>
            <NavLink to="/admin/inv/movements">Movement Log</NavLink>
          </NavGroup>

          {isSysAdmin && (
            <NavGroup label="SYSTEM ADMIN" paths={['/admin/sys']} pathname={pathname}>
              <NavLink to="/admin/sys/departments">Departments</NavLink>
              <NavLink to="/admin/sys/roles">Roles</NavLink>
              <NavLink to="/admin/sys/users">Users</NavLink>
            </NavGroup>
          )}
        </nav>
        <div className="sidebar-user">
          <div className="row">
            <div className="avatar" style={{ background: 'var(--accent)' }}>{initials}</div>
            <div>
              <b>{user?.fullName}</b>
              <span>{user?.role?.replace(/_/g, ' ')}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>Log out</button>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="chip">{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
            <div className="avatar" style={{ background: 'var(--accent)' }}>{initials}</div>
          </div>
        </header>
        <div className="content"><Outlet /></div>
      </div>
    </div>
  );
}
