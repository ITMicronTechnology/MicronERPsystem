<<<<<<< HEAD
import { isAdminRole, isCommercialRole, isStoreRole } from "../api/types";
import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useMobileNav } from "./useMobileNav";
import logo from "../assests/logo_red.png"; // adjust the path if needed
import { ReactNode, useEffect, useState } from "react";

import UserMenu, { requestLogout } from "../components/UserMenu";
import { IcMessage } from "../components/icons";
const TITLES: Record<string, [string, string]> = {
  "/messages": ["Messages", ""],
  "/": ["My Dashboard", ""],
  "/jobs": ["Job Portal", ""],
  "/my-jobs": ["My Jobs", ""],

  "/stock/add": ["Add Stock", ""],
  "/stock": ["Stock", ""],
  "/stock/history": ["Stock History", ""],

  "/log-works": ["Log Works", ""],
  "/stock-requests": ["Stock Requests", ""],
  "/returns": ["Returns", ""],
  "/emergency-job": ["Emergency Jobs", ""],
  "/logistics-request": ["Send to Logistics", ""],
  "/leaves": ["My Leaves", ""],
  "/profile": ["My Profile", ""],
=======
import { isAdminRole, isCommercialRole, isStoreRole } from '../api/types';
import { NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useMobileNav } from './useMobileNav';
import logo from "../assests/logo_red.png"; // adjust the path if needed
import { ReactNode, useEffect, useState } from 'react';
import './store-nav.css';

const TITLES: Record<string, [string, string]> = {
  '/': ['My Dashboard', ''],
  '/jobs': ['Job Portal', ''],
  '/my-jobs': ['My Jobs', ''],

  '/stock/add': ['Add Stock', ''],
  '/stock': ['Stock', ''],
  '/stock/history': ['Stock History', ''],

  '/log-works': ['Log Works', ''],
  '/stock-requests': ['Stock Requests', ''],
  '/profile': ['My Profile', '']
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
};

/* ---------- Sidebar nav icons (lucide-style, 18x18, stroke) ---------- */
const iconProps = {
<<<<<<< HEAD
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const IcDashboard = () => (
  <svg {...iconProps}>
    <rect x="3" y="3" width="7" height="9" rx="1.5" />
    <rect x="14" y="3" width="7" height="5" rx="1.5" />
    <rect x="14" y="12" width="7" height="9" rx="1.5" />
    <rect x="3" y="16" width="7" height="5" rx="1.5" />
  </svg>
);
const IcJobPortal = () => (
  <svg {...iconProps}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <path d="M3 12h18" />
  </svg>
);
const IcMyJobs = () => (
  <svg {...iconProps}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);
const IcLayers = () => (
  <svg {...iconProps}>
    <path d="M12 2l9 5-9 5-9-5 9-5z" />
    <path d="M3 12l9 5 9-5" />
    <path d="M3 17l9 5 9-5" />
  </svg>
);
const IcLogWorks = () => (
  <svg {...iconProps}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d="M9 13h6" />
    <path d="M9 17h6" />
  </svg>
);
const IcStockRequest = () => (
  <svg {...iconProps}>
    <path d="M20 7l-8-4-8 4 8 4 8-4z" />
    <path d="M4 7v10l8 4 8-4V7" />
    <path d="M12 11v10" />
    <path d="M9 3.5L16 7.5" />
  </svg>
);
const IcProfile = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
  </svg>
);
const IcReturn = () => (
  <svg {...iconProps}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10a6 6 0 0 1 0 12H8" />
  </svg>
);
const IcSiren = () => (
  <svg {...iconProps}>
    <path d="M7 18v-5a5 5 0 0 1 10 0v5" />
    <path d="M5 18h14" />
    <path d="M12 3v2M5 7 3.6 5.6M19 7l1.4-1.4" />
    <rect x="4" y="18" width="16" height="3" rx="1" />
  </svg>
);
const IcSendTruck = () => (
  <svg {...iconProps}>
    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" />
    <circle cx="7" cy="18.5" r="1.5" />
    <circle cx="17.5" cy="18.5" r="1.5" />
  </svg>
);
const IcLeave = () => (
  <svg {...iconProps}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M8 3v4M16 3v4M3 11h18" />
    <path d="M9 16l2 2 4-4" />
  </svg>
);
const IcChevron = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="nav-chevron"
  >
=======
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
const IcLayers = () => (
  <svg {...iconProps}><path d="M12 2l9 5-9 5-9-5 9-5z" /><path d="M3 12l9 5 9-5" /><path d="M3 17l9 5 9-5" /></svg>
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
const IcChevron = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="nav-chevron">
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    <polyline points="9 6 15 12 9 18" />
  </svg>
);

// Plain link entries render as before. A "group" entry renders as a
// toggle button that expands into its own list of sub-links (e.g. Stock ->
// Stock List / Add Stock / Stock History) without touching any other nav
// item or route.
<<<<<<< HEAD
interface LinkItem {
  type: "link";
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}
interface GroupItem {
  type: "group";
  key: string;
  label: string;
  icon: ReactNode;
  children: { to: string; label: string; end?: boolean }[];
}
type NavEntry = LinkItem | GroupItem;

const NAV: NavEntry[] = [
  {
    type: "link",
    to: "/",
    label: "Dashboard",
    icon: <IcDashboard />,
    end: true,
  },
  { type: "link", to: "/jobs", label: "Job Portal", icon: <IcJobPortal /> },
  { type: "link", to: "/my-jobs", label: "My Jobs", icon: <IcMyJobs /> },
  {
    type: "group",
    key: "stock",
    label: "Stock",
    icon: <IcLayers />,
    children: [
      { to: "/stock/add", label: "Add Stock" },
      { to: "/stock", label: "Stock List", end: true },
      { to: "/stock/history", label: "Stock History" },
    ],
  },
  { type: "link", to: "/log-works", label: "Log Works", icon: <IcLogWorks /> },
  {
    type: "link",
    to: "/stock-requests",
    label: "Stock Requests",
    icon: <IcStockRequest />,
  },
  { type: "link", to: "/returns", label: "Returns", icon: <IcReturn /> },
  {
    type: "link",
    to: "/emergency-job",
    label: "Emergency Jobs",
    icon: <IcSiren />,
  },
  {
    type: "link",
    to: "/logistics-request",
    label: "Send to Logistics",
    icon: <IcSendTruck />,
  },
  { type: "link", to: "/leaves", label: "My Leaves", icon: <IcLeave /> },
  { type: "link", to: "/messages", label: "Messages", icon: <IcMessage /> },
  { type: "link", to: "/profile", label: "My Profile", icon: <IcProfile /> },
=======
interface LinkItem { type: 'link'; to: string; label: string; icon: ReactNode; end?: boolean; }
interface GroupItem { type: 'group'; key: string; label: string; icon: ReactNode; children: { to: string; label: string; end?: boolean }[]; }
type NavEntry = LinkItem | GroupItem;

const NAV: NavEntry[] = [
  { type: 'link', to: '/', label: 'Dashboard', icon: <IcDashboard />, end: true },
  { type: 'link', to: '/jobs', label: 'Job Portal', icon: <IcJobPortal /> },
  { type: 'link', to: '/my-jobs', label: 'My Jobs', icon: <IcMyJobs /> },
  {
    type: 'group', key: 'stock', label: 'Stock', icon: <IcLayers />,
    children: [
      { to: '/stock/add', label: 'Add Stock' },
      { to: '/stock', label: 'Stock List', end: true },
      { to: '/stock/history', label: 'Stock History' },
    ],
  },
  { type: 'link', to: '/log-works', label: 'Log Works', icon: <IcLogWorks /> },
  { type: 'link', to: '/stock-requests', label: 'Stock Requests', icon: <IcStockRequest /> },
  { type: 'link', to: '/profile', label: 'My Profile', icon: <IcProfile /> },
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
];

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();

  // Which groups are expanded. A group auto-opens whenever the current
  // route is one of its children, so deep-linking into /stock/add lands
  // with "Stock" already expanded.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      for (const entry of NAV) {
<<<<<<< HEAD
        if (
          entry.type === "group" &&
          entry.children.some(
            (c) => pathname === c.to || pathname.startsWith(c.to + "/"),
          )
        ) {
=======
        if (entry.type === 'group' && entry.children.some((c) => pathname === c.to || pathname.startsWith(c.to + '/'))) {
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          next[entry.key] = true;
        }
      }
      return next;
    });
  }, [pathname]);

  if (isAdminRole(user?.role)) return <Navigate to="/admin" replace />;
  if (isStoreRole(user?.role)) return <Navigate to="/store" replace />;
<<<<<<< HEAD
  if (isCommercialRole(user?.role))
    return <Navigate to="/procurement" replace />;

  const [title, sub] = TITLES[pathname] ?? ["Micron ERP", ""];
  const initials = (user?.fullName ?? "U")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
=======
  if (isCommercialRole(user?.role)) return <Navigate to="/procurement" replace />;

  const [title, sub] = TITLES[pathname] ?? ['Micron ERP', ''];
  const initials = (user?.fullName ?? 'U')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    .toUpperCase();

  // Logout confirmation
  const handleLogout = () => {
<<<<<<< HEAD
    const confirmLogout = window.confirm("Are you sure you want to log out?");
=======
    const confirmLogout = window.confirm(
      "Are you sure you want to log out?"
    );
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

    if (confirmLogout) {
      logout();
    }
  };

<<<<<<< HEAD
  const toggleGroup = (key: string) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
=======
  const toggleGroup = (key: string) => setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  return (
    <div className="shell">
      <div
<<<<<<< HEAD
        className={`sidebar-backdrop ${open ? "show" : ""}`}
        onClick={() => setOpen(false)}
      />

      <aside className={`sidebar ${open ? "open" : ""}`}>
=======
        className={`sidebar-backdrop ${open ? 'show' : ''}`}
        onClick={() => setOpen(false)}
      />

      <aside className={`sidebar ${open ? 'open' : ''}`}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
          {NAV.map((entry) => {
<<<<<<< HEAD
            if (entry.type === "link") {
              return (
                <NavLink
                  key={entry.to}
                  to={entry.to}
                  end={entry.end}
                  style={{ display: "flex", alignItems: "center", gap: 10 }}
                >
                  {entry.icon}
                  <span>{entry.label}</span>
=======
            if (entry.type === 'link') {
              return (
                <NavLink key={entry.to} to={entry.to} end={entry.end} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {entry.icon}<span>{entry.label}</span>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                </NavLink>
              );
            }
            const isOpen = Boolean(openGroups[entry.key]);
<<<<<<< HEAD
            const childActive = entry.children.some(
              (c) => pathname === c.to || pathname.startsWith(c.to + "/"),
            );
            return (
              <div
                key={entry.key}
                className={`nav-group${childActive ? " nav-group-active" : ""}`}
              >
=======
            const childActive = entry.children.some((c) => pathname === c.to || pathname.startsWith(c.to + '/'));
            return (
              <div key={entry.key} className={`nav-group${childActive ? ' nav-group-active' : ''}`}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                <button
                  type="button"
                  className="nav-group-btn"
                  onClick={() => toggleGroup(entry.key)}
                  aria-expanded={isOpen}
                >
<<<<<<< HEAD
                  {entry.icon}
                  <span>{entry.label}</span>
                  <span className={`nav-chevron-wrap${isOpen ? " open" : ""}`}>
                    <IcChevron />
                  </span>
                </button>
                <div className={`nav-sub${isOpen ? " open" : ""}`}>
=======
                  {entry.icon}<span>{entry.label}</span>
                  <span className={`nav-chevron-wrap${isOpen ? ' open' : ''}`}><IcChevron /></span>
                </button>
                <div className={`nav-sub${isOpen ? ' open' : ''}`}>
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                  {entry.children.map((c) => (
                    <NavLink key={c.to} to={c.to} end={c.end}>
                      <span className="nav-sub-dot" />
                      <span>{c.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="sidebar-user">
          <div className="row">
            {(user as any)?.image ? (
              <img
                src={(user as any).image}
<<<<<<< HEAD
                alt={user?.fullName ?? "Profile"}
                className="avatar"
                style={{
                  objectFit: "cover",
                  borderRadius: "50%",
=======
                alt={user?.fullName ?? 'Profile'}
                className="avatar"
                style={{
                  objectFit: 'cover',
                  borderRadius: '50%'
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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

<<<<<<< HEAD
          <button className="logout-btn" onClick={requestLogout}>
=======
          <button
            className="logout-btn"
            onClick={handleLogout}
          >
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            Log out
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div
            style={{
<<<<<<< HEAD
              display: "flex",
              alignItems: "center",
              gap: 12,
              minWidth: 0,
=======
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              minWidth: 0
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span className="chip">
              {new Date().toLocaleDateString("en-GB", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>

            <UserMenu profilePath="/profile" />
=======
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </div>
        </header>

        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  );
<<<<<<< HEAD
}
=======
}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
