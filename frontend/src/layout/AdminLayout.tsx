<<<<<<< HEAD
import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { useState, ReactNode } from "react";
import { useAuth } from "../auth/AuthContext";
import { isAdminRole } from "../api/types";
import { useMobileNav } from "./useMobileNav";
import { ADMIN_NAV_ICON } from "./adminNavIcons";
import UserMenu, { requestLogout } from "../components/UserMenu";
=======
import { NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useState, ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { isAdminRole } from '../api/types';
import { useMobileNav } from './useMobileNav';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import logo from "../assests/logo_red.png"; // adjust the path if needed
/**
 * A collapsible sidebar section. The header toggles the group open/closed.
 * `paths` lists the route prefixes this group owns; if the current page is one
 * of them the group starts open (so you always see where you are).
 */
<<<<<<< HEAD
function NavGroup({
  label,
  paths,
  pathname,
  children,
}: {
  label: string;
  paths: string[];
  pathname: string;
  children: ReactNode;
}) {
  const containsActive = paths.some((p) =>
    p.endsWith("$") ? pathname === p.slice(0, -1) : pathname.startsWith(p),
  );
  const [open, setOpen] = useState(containsActive);
  return (
    <div className={`nav-group ${open ? "open" : ""}`}>
      <button
        type="button"
        className="nav-group-head"
        onClick={() => setOpen((o) => !o)}
      >
        <span>{label}</span>
        <span className="nav-caret" aria-hidden>
          ▸
        </span>
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      </button>
      <div className="nav-group-body">{children}</div>
    </div>
  );
}

const TITLES: Record<string, [string, string]> = {
<<<<<<< HEAD
  "/admin": ["Dashboard", ""],
  "/admin/jobs": ["IT Department Jobs", ""],
  "/admin/employees": ["Employees", ""],
  "/admin/clients": ["Clients", ""],
  "/admin/suppliers": ["Suppliers", ""],
  "/admin/items": ["Stocks", ""],
  "/admin/delivery-jobs": ["Logistic Department Jobs", ""],
  "/admin/procurement-jobs": ["Procurement Department Jobs", ""],
  "/admin/accounts-jobs": ["Accounts Department Jobs", ""],
  "/admin/messages": ["Messages", ""],
  "/admin/repair-items": ["Repair Items", ""],
  "/admin/supplier-stats": ["Supplier Analytics", ""],
  "/admin/audit": ["User Activity", ""],
  "/admin/customers": ["Customers", ""],
  "/admin/customers/dashboard": ["Customer Dashboard", ""],
  "/admin/customers/orders": ["Customer Orders", ""],
  "/admin/customers/invoices": ["Customer Invoices", ""],
  "/admin/customers/deliveries": ["Delivery Management", ""],
  "/admin/customers/returns": ["Returns", ""],
  "/admin/customers/communication": ["Customer Communication", ""],
  "/admin/customers/analytics": ["Customer Analytics", ""],
  "/admin/customers/reports": ["Customer Reports", ""],
  "/admin/leaves": ["Leaves", ""],
  "/admin/my-leaves": ["My Leaves", ""],
  "/admin/profile": ["My Profile", ""],
  "/admin/cm/intakes": ["Product Intake", ""],
  "/admin/cm/diagnoses": [
    "Diagnosis & Repair",
    "Internal technical verification, repair report & QC",
  ],
  "/admin/cm/deliveries": [
    "Delivery & Acceptance",
    "Product release and customer acceptance records",
  ],
  "/admin/cm/installations": [
    "Installation Job Sheets",
    "New installation / product repair job sheets",
  ],
  "/admin/sys/departments": ["Departments", ""],
  "/admin/sys/roles": ["Roles", ""],
  "/admin/sys/users": ["Users", ""],
  "/admin/inv": ["Inventory Overview", ""],
  "/admin/inv/catalog": ["Catalogue", ""],
  "/admin/inv/items": ["Items", ""],
  "/admin/inv/warehouses": ["Warehouses", ""],
  "/admin/inv/stock": ["Stock", ""],
  "/admin/inv/move": ["Stock Movements", ""],
  "/admin/inv/serials": ["Serial Lookup", ""],
  "/admin/inv/movements": ["Movement Log", ""],
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
};

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();

  if (!isAdminRole(user?.role)) return <Navigate to="/" replace />;
<<<<<<< HEAD
  const isSysAdmin = user?.role === "SYSTEM_ADMIN";
=======
  const isSysAdmin = user?.role === 'SYSTEM_ADMIN';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  const poDetail = /^\/admin\/proc\/pos\/[^/]+$/.test(pathname);
  const soDetail = /^\/admin\/sales\/orders\/[^/]+$/.test(pathname);
  const invDetail = /^\/admin\/sales\/invoices\/[^/]+$/.test(pathname);
<<<<<<< HEAD
  const [title, sub] =
    TITLES[pathname] ??
    (poDetail
      ? ["Purchase Order", "Order detail and goods receiving"]
      : soDetail
        ? ["Sales Order", "Order detail and invoicing"]
        : invDetail
          ? ["Invoice", "Invoice detail and payments"]
          : /^\/admin\/service\/requests\/[^/]+$/.test(pathname)
            ? ["Service Request", "Request detail and tickets"]
            : /^\/admin\/service\/tickets\/[^/]+$/.test(pathname)
              ? ["Service Ticket", "Diagnosis, parts, reports and status"]
              : ["Admin", ""]);
  const initials = (user?.fullName ?? "A")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const img = (user as { image?: string | null } | null)?.image;

  return (
    <div className="shell">
      <div
        className={`sidebar-backdrop ${open ? "show" : ""}`}
        onClick={() => setOpen(false)}
      />
      <aside className={`sidebar ${open ? "open" : ""}`}>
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
        <span
          className="portal-tag"
          style={
            isSysAdmin
              ? { background: "rgba(179,49,43,.25)", color: "#F1A7A3" }
              : { background: "rgba(255,255,255,.12)", color: "#D0D0D0" }
          }
        >
          {isSysAdmin ? "SYSTEM ADMIN" : "ADMIN PORTAL"}
        </span>
        <nav className="nav">
          <NavGroup
            label="MAIN"
            paths={[
              "/admin$",
              "/admin/jobs",
              "/admin/delivery-jobs",
              "/admin/procurement-jobs",
              "/admin/accounts-jobs",
              "/admin/employees",
              "/admin/clients",
              "/admin/suppliers",
              "/admin/supplier-stats",
              "/admin/items",
              "/admin/repair-items",
              "/admin/audit",
            ]}
            pathname={pathname}
          >
            <NavLink to="/admin" end>
              {ADMIN_NAV_ICON["/admin"]}
              <span>Dashboard</span>
            </NavLink>
            {/* Jobs, split by department per the spec */}
            <NavLink to="/admin/jobs">
              {ADMIN_NAV_ICON["/admin/jobs"]}
              <span>Jobs — IT Department</span>
            </NavLink>
            <NavLink to="/admin/delivery-jobs">
              {ADMIN_NAV_ICON["/admin/delivery-jobs"]}
              <span>Jobs — Logistic Department</span>
            </NavLink>
            <NavLink to="/admin/procurement-jobs">
              {ADMIN_NAV_ICON["/admin/procurement-jobs"]}
              <span>Jobs — Procurement Department</span>
            </NavLink>
            <NavLink to="/admin/accounts-jobs">
              {ADMIN_NAV_ICON["/admin/accounts-jobs"]}
              <span>Jobs — Accounts Department</span>
            </NavLink>
            <NavLink to="/admin/employees">
              {ADMIN_NAV_ICON["/admin/employees"]}
              <span>Employees</span>
            </NavLink>
            <NavLink to="/admin/clients">
              {ADMIN_NAV_ICON["/admin/clients"]}
              <span>Clients</span>
            </NavLink>
            <NavLink to="/admin/suppliers">
              {ADMIN_NAV_ICON["/admin/suppliers"]}
              <span>Suppliers</span>
            </NavLink>
            <NavLink to="/admin/supplier-stats">
              {ADMIN_NAV_ICON["/admin/supplier-stats"]}
              <span>Supplier Analytics</span>
            </NavLink>
            {/* "Items" is the Stocks section: add products, stock, stock history */}
            <NavLink to="/admin/items">
              {ADMIN_NAV_ICON["/admin/items"]}
              <span>Stocks</span>
            </NavLink>
            <NavLink to="/admin/repair-items">
              {ADMIN_NAV_ICON["/admin/repair-items"]}
              <span>Repair Items</span>
            </NavLink>
            <NavLink to="/admin/audit">
              {ADMIN_NAV_ICON["/admin/audit"]}
              <span>User Activity</span>
            </NavLink>
          </NavGroup>

          {/* Approving is ADMIN + SYSTEM_ADMIN only; "My Leaves" is their own
              request page, which a main admin then approves. */}
          <NavGroup
            label="LEAVE"
            paths={["/admin/leaves", "/admin/my-leaves"]}
            pathname={pathname}
          >
            <NavLink to="/admin/leaves">
              {ADMIN_NAV_ICON["/admin/leaves"]}
              <span>Leaves</span>
            </NavLink>
            <NavLink to="/admin/my-leaves">
              {ADMIN_NAV_ICON["/admin/my-leaves"]}
              <span>My Leaves</span>
            </NavLink>
          </NavGroup>

          <NavGroup
            label="CUSTOMER MANAGEMENT"
            paths={["/admin/customers"]}
            pathname={pathname}
          >
            <NavLink to="/admin/customers/dashboard">
              {ADMIN_NAV_ICON["/admin/customers/dashboard"]}
              <span>Customer Dashboard</span>
            </NavLink>
            <NavLink to="/admin/customers" end>
              {ADMIN_NAV_ICON["/admin/customers"]}
              <span>Customer List</span>
            </NavLink>
            <NavLink to="/admin/customers/orders">
              {ADMIN_NAV_ICON["/admin/customers/orders"]}
              <span>Customer Orders</span>
            </NavLink>
            <NavLink to="/admin/customers/invoices">
              {ADMIN_NAV_ICON["/admin/customers/invoices"]}
              <span>Customer Invoices</span>
            </NavLink>
            <NavLink to="/admin/customers/deliveries">
              {ADMIN_NAV_ICON["/admin/customers/deliveries"]}
              <span>Delivery Management</span>
            </NavLink>
            <NavLink to="/admin/customers/returns">
              {ADMIN_NAV_ICON["/admin/customers/returns"]}
              <span>Returns</span>
            </NavLink>
            <NavLink to="/admin/customers/communication">
              {ADMIN_NAV_ICON["/admin/customers/communication"]}
              <span>Communication</span>
            </NavLink>
            <NavLink to="/admin/customers/analytics">
              {ADMIN_NAV_ICON["/admin/customers/analytics"]}
              <span>Customer Analytics</span>
            </NavLink>
            <NavLink to="/admin/customers/reports">
              {ADMIN_NAV_ICON["/admin/customers/reports"]}
              <span>Customer Reports</span>
            </NavLink>
          </NavGroup>

          {/* The four service forms are their own section — they are filled in
              one after another as a unit and have nothing to do with the
              customer register above. */}
          <NavGroup label="FORMS" paths={["/admin/cm"]} pathname={pathname}>
            <NavLink to="/admin/cm/intakes">
              {ADMIN_NAV_ICON["/admin/cm/intakes"]}
              <span>Product Intake</span>
            </NavLink>
            <NavLink to="/admin/cm/diagnoses">
              {ADMIN_NAV_ICON["/admin/cm/diagnoses"]}
              <span>Diagnosis &amp; Repair</span>
            </NavLink>
            <NavLink to="/admin/cm/deliveries">
              {ADMIN_NAV_ICON["/admin/cm/deliveries"]}
              <span>Delivery &amp; Acceptance</span>
            </NavLink>
            <NavLink to="/admin/cm/installations">
              {ADMIN_NAV_ICON["/admin/cm/installations"]}
              <span>Installation Job Sheets</span>
            </NavLink>
          </NavGroup>

          <NavGroup
            label="INVENTORY"
            paths={["/admin/inv"]}
            pathname={pathname}
          >
            <NavLink to="/admin/inv" end>
              {ADMIN_NAV_ICON["/admin/inv"]}
              <span>Overview</span>
            </NavLink>
            <NavLink to="/admin/inv/items">
              {ADMIN_NAV_ICON["/admin/inv/items"]}
              <span>Items</span>
            </NavLink>
            <NavLink to="/admin/inv/stock">
              {ADMIN_NAV_ICON["/admin/inv/stock"]}
              <span>Stock</span>
            </NavLink>
            <NavLink to="/admin/inv/move">
              {ADMIN_NAV_ICON["/admin/inv/move"]}
              <span>Stock Movements</span>
            </NavLink>
            <NavLink to="/admin/inv/serials">
              {ADMIN_NAV_ICON["/admin/inv/serials"]}
              <span>Serial Lookup</span>
            </NavLink>
            <NavLink to="/admin/inv/catalog">
              {ADMIN_NAV_ICON["/admin/inv/catalog"]}
              <span>Catalogue</span>
            </NavLink>
            <NavLink to="/admin/inv/warehouses">
              {ADMIN_NAV_ICON["/admin/inv/warehouses"]}
              <span>Warehouses</span>
            </NavLink>
            <NavLink to="/admin/inv/movements">
              {ADMIN_NAV_ICON["/admin/inv/movements"]}
              <span>Movement Log</span>
            </NavLink>
          </NavGroup>

          {isSysAdmin && (
            <NavGroup
              label="SYSTEM ADMIN"
              paths={["/admin/sys"]}
              pathname={pathname}
            >
              <NavLink to="/admin/sys/departments">
                {ADMIN_NAV_ICON["/admin/sys/departments"]}
                <span>Departments</span>
              </NavLink>
              <NavLink to="/admin/sys/roles">
                {ADMIN_NAV_ICON["/admin/sys/roles"]}
                <span>Roles</span>
              </NavLink>
              <NavLink to="/admin/sys/users">
                {ADMIN_NAV_ICON["/admin/sys/users"]}
                <span>Users</span>
              </NavLink>
            </NavGroup>
          )}

          <NavGroup
            label="MY ACCOUNT"
            paths={["/admin/profile", "/admin/messages"]}
            pathname={pathname}
          >
            <NavLink to="/admin/messages">
              {ADMIN_NAV_ICON["/admin/messages"]}
              <span>Messages</span>
            </NavLink>
            <NavLink to="/admin/profile">
              {ADMIN_NAV_ICON["/admin/profile"]}
              <span>My Profile</span>
            </NavLink>
          </NavGroup>
        </nav>
        <div className="sidebar-user">
          <div className="row">
            {img ? (
              <img
                src={img}
                alt={user?.fullName ?? "Profile"}
                className="avatar"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <div className="avatar" style={{ background: "var(--accent)" }}>
                {initials}
              </div>
            )}
            <div>
              <b>{user?.fullName}</b>
              <span>{user?.role?.replace(/_/g, " ")}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={requestLogout}>
            Log out
          </button>
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
<<<<<<< HEAD
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              minWidth: 0,
            }}
          >
            <button
              className="hamburger"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <span />
            </button>
=======
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button className="hamburger" onClick={() => setOpen(true)} aria-label="Open menu"><span /></button>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <div style={{ minWidth: 0 }}>
              <h1>{title}</h1>
              <div className="sub">{sub}</div>
            </div>
          </div>
<<<<<<< HEAD
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span className="chip">
              {new Date().toLocaleDateString("en-GB", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
            <UserMenu profilePath="/admin/profile" />
          </div>
        </header>
        <div className="content">
          <Outlet />
        </div>
=======
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="chip">{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
            <div className="avatar" style={{ background: 'var(--accent)' }}>{initials}</div>
          </div>
        </header>
        <div className="content"><Outlet /></div>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
      </div>
    </div>
  );
}
