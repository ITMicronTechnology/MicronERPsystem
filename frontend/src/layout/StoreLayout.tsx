<<<<<<< HEAD
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { isAdminRole, isStoreRole } from "../api/types";
import { useMobileNav } from "./useMobileNav";
import logo from "../assests/logo_red.png";
import { ReactNode } from "react";
import UserMenu, { requestLogout } from "../components/UserMenu";
import { IcMessage } from "../components/icons";
import {
  IcDashboard,
  IcLayers,
  IcPackagePlus,
  IcBarcode,
  IcClipboard,
  IcTransfer,
  IcTruck,
  IcBox,
} from "../components/icons";

const iconProps: React.SVGProps<SVGSVGElement> = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};
const IcProfile = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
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
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { isAdminRole, isStoreRole } from '../api/types';
import { useMobileNav } from './useMobileNav';
import logo from '../assests/logo_red.png';
import { ReactNode } from 'react';
import {
  IcDashboard, IcLayers, IcPackagePlus, IcBarcode, IcClipboard, IcTransfer, IcTruck, IcBox,
} from '../components/icons';
import './store-nav.css';

const iconProps: React.SVGProps<SVGSVGElement> = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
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
    to: "/store",
    label: "Dashboard",
    icon: <IcDashboard />,
    end: true,
  },
  {
    type: "group",
    key: "stock",
    label: "Stock",
    icon: <IcLayers />,
    children: [
      { to: "/store/stock/add", label: "Add Stock" },
      { to: "/store/stock", label: "Stock List", end: true },
      { to: "/store/stock/history", label: "Stock History" },
    ],
  },
  {
    type: "link",
    to: "/store/goods",
    label: "Goods In / Out",
    icon: <IcPackagePlus />,
  },
  {
    type: "link",
    to: "/store/serials",
    label: "Serials & Barcodes",
    icon: <IcBarcode />,
  },
  {
    type: "link",
    to: "/store/requests",
    label: "Stock Requests",
    icon: <IcClipboard />,
  },
  {
    type: "link",
    to: "/store/transfers",
    label: "Transfers",
    icon: <IcTransfer />,
  },
  {
    type: "link",
    to: "/store/delivery",
    label: "Delivery Advice",
    icon: <IcTruck />,
  },
  { type: "link", to: "/store/leaves", label: "My Leaves", icon: <IcLeave /> },
  {
    type: "link",
    to: "/store/messages",
    label: "Messages",
    icon: <IcMessage />,
  },
  {
    type: "link",
    to: "/store/profile",
    label: "My Profile",
    icon: <IcProfile />,
  },
];

const TITLES: Record<string, [string, string]> = {
  "/store/messages": ["Messages", ""],
  "/store": ["Store Dashboard", ""],
  "/store/stock": ["Stock", ""],
  "/store/stock/add": ["Add Stock", ""],
  "/store/stock/history": ["Stock History", ""],
  "/store/goods": ["Goods In / Out", ""],
  "/store/serials": ["Serials & Barcodes", ""],
  "/store/requests": ["Stock Requests", ""],
  "/store/transfers": ["Transfers", ""],
  "/store/delivery": ["Delivery Advice", ""],
  "/store/leaves": ["My Leaves", ""],
  "/store/profile": ["My Profile", ""],
=======
interface LinkItem { type: 'link'; to: string; label: string; icon: ReactNode; end?: boolean; }
interface GroupItem { type: 'group'; key: string; label: string; icon: ReactNode; children: { to: string; label: string; end?: boolean }[]; }
type NavEntry = LinkItem | GroupItem;

const NAV: NavEntry[] = [
  { type: 'link', to: '/store', label: 'Dashboard', icon: <IcDashboard />, end: true },
  {
    type: 'group', key: 'stock', label: 'Stock', icon: <IcLayers />,
    children: [

      { to: '/store/stock/add', label: 'Add Stock' },
      { to: '/store/stock', label: 'Stock List', end: true },
      { to: '/store/stock/history', label: 'Stock History' },
    ],
  },
  { type: 'link', to: '/store/goods', label: 'Goods In / Out', icon: <IcPackagePlus /> },
  { type: 'link', to: '/store/serials', label: 'Serials & Barcodes', icon: <IcBarcode /> },
  { type: 'link', to: '/store/requests', label: 'Stock Requests', icon: <IcClipboard /> },
  { type: 'link', to: '/store/transfers', label: 'Transfers', icon: <IcTransfer /> },
  { type: 'link', to: '/store/delivery', label: 'Delivery Advice', icon: <IcTruck /> },
  { type: 'link', to: '/store/profile', label: 'Profile', icon: <IcProfile /> },
];

const TITLES: Record<string, [string, string]> = {
  '/store': ['Store Dashboard', ''],
  '/store/stock': ['Stock', ''],
  '/store/stock/add': ['Add Stock', ''],
  '/store/stock/history': ['Stock History',''],
  '/store/goods': ['Goods In / Out', ''],
  '/store/serials': ['Serials & Barcodes', ''],
  '/store/requests': ['Stock Requests', ''],
  '/store/transfers': ['Transfers', ''],
  '/store/delivery': ['Delivery Advice', ''],
  '/store/profile': ['My Profile', ''],
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
};

/**
 * Dedicated Store portal for the store keeper (LOGISTICS_OFFICER) and admins.
 * Same treatment as the other portals: the user's name, department and profile
 * image are shown; nobody else can enter.
 */
export default function StoreLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();

  // Which groups are expanded. A group auto-opens whenever the current
  // route is one of its children, so deep-linking into /store/stock/add
  // lands with "Stock" already expanded.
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

<<<<<<< HEAD
  if (!isStoreRole(user?.role) && !isAdminRole(user?.role))
    return <Navigate to="/" replace />;

  const [title, sub] = TITLES[pathname] ?? ["Store", ""];
  const dept = user?.department || "Logistics & Stores";
  const initials = (user?.fullName ?? "U")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const img = (user as { image?: string | null } | null)?.image;

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to log out?")) logout();
  };
  const toggleGroup = (key: string) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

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
=======
  if (!isStoreRole(user?.role) && !isAdminRole(user?.role)) return <Navigate to="/" replace />;

  const [title, sub] = TITLES[pathname] ?? ['Store', ''];
  const dept = user?.department || 'Logistics & Stores';
  const initials = (user?.fullName ?? 'U').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const img = (user as { image?: string | null } | null)?.image;

  const handleLogout = () => { if (window.confirm('Are you sure you want to log out?')) logout(); };
  const toggleGroup = (key: string) => setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="shell">
      <div className={`sidebar-backdrop ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <button className="sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          <span aria-hidden>&times;</span>
        </button>
        <div className="brand">
          <div className="brand-mark">
<<<<<<< HEAD
            <img
              src={logo}
              alt="Logo"
              className="brand-logo"
              width="24"
              height="24"
            />
=======
            <img src={logo} alt="Logo" className="brand-logo" width="24" height="24" />
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          </div>
          <div>
            <div className="brand-name">MICRON ERP</div>
            <div className="brand-sub">STORE &amp; INVENTORY</div>
          </div>
        </div>
<<<<<<< HEAD
        <span
          className="portal-tag"
          style={{ background: "rgba(192,20,44,.22)", color: "#F1A7A3" }}
        >
          {isAdminRole(user?.role) ? "ADMIN PREVIEW" : "STORE"}
        </span>
        <nav className="nav">
          {NAV.map((entry) => {
            if (entry.type === "link") {
              return (
                <NavLink key={entry.to} to={entry.to} end={entry.end}>
                  {entry.icon}
                  <span>{entry.label}</span>
                </NavLink>
              );
            }
            const isOpen = Boolean(openGroups[entry.key]);
            const childActive = entry.children.some(
              (c) => pathname === c.to || pathname.startsWith(c.to + "/"),
            );
            return (
              <div
                key={entry.key}
                className={`nav-group${childActive ? " nav-group-active" : ""}`}
              >
=======
        <span className="portal-tag" style={{ background: 'rgba(192,20,44,.22)', color: '#F1A7A3' }}>
          {isAdminRole(user?.role) ? 'ADMIN PREVIEW' : 'STORE'}
        </span>
        <nav className="nav">
          {NAV.map((entry) => {
            if (entry.type === 'link') {
              return <NavLink key={entry.to} to={entry.to} end={entry.end}>{entry.icon}<span>{entry.label}</span></NavLink>;
            }
            const isOpen = Boolean(openGroups[entry.key]);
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
<<<<<<< HEAD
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
=======
            {img
              ? <img src={img} alt={user?.fullName ?? 'Profile'} className="avatar" style={{ objectFit: 'cover' }} />
              : <div className="avatar" style={{ background: 'var(--accent)' }}>{initials}</div>}
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
            <div>
              <b>{user?.fullName}</b>
              <span>{dept}</span>
            </div>
          </div>
<<<<<<< HEAD
          <button className="logout-btn" onClick={requestLogout}>
            Log out
          </button>
=======
          <button className="logout-btn" onClick={handleLogout}>Log out</button>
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
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span className="chip">
              {new Date().toLocaleDateString("en-GB", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
            <div className="tb-user">
              <UserMenu profilePath="/store/profile" />
            </div>
          </div>
        </header>
        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
=======
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="chip">{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
            <div className="tb-user">
              <div className="who"><b>{user?.fullName}</b><span>{dept}</span></div>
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
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
