import { ReactNode, useState } from "react";
import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { isAdminRole, isItAdminRole } from "../api/types";
import { useMobileNav } from "./useMobileNav";
import logo from "../assests/logo_red.png";
import {
  IcDashboard,
  IcClipboard,
  IcSettings,
  IcTransfer,
} from "../components/icons";

import UserMenu, { requestLogout } from "../components/UserMenu";
import { IcMessage } from "../components/icons";
/**
 * IT Admin portal — the slice of the admin console that runs the IT
 * department: create and assign IT jobs, watch what IT users are doing, and
 * the usual leave/profile pages.
 *
 * Same shell and colours as every other portal; only the nav differs.
 */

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

interface Item {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

const NAV: Item[] = [
  { to: "/it-admin", label: "Dashboard", icon: <IcDashboard />, end: true },
  { to: "/it-admin/jobs", label: "IT Jobs", icon: <IcClipboard /> },
  { to: "/it-admin/returns", label: "Returns", icon: <IcTransfer /> },
  { to: "/it-admin/audit", label: "User Activity", icon: <IcSettings /> },
  { to: "/it-admin/leaves", label: "My Leaves", icon: <IcLeave /> },
  { to: "/it-admin/messages", label: "Messages", icon: <IcMessage /> },
  { to: "/it-admin/profile", label: "My Profile", icon: <IcProfile /> },
];

const TITLES: Record<string, [string, string]> = {
  "/it-admin/messages": ["Messages", ""],
  "/it-admin": ["IT Admin Dashboard", ""],
  "/it-admin/jobs": ["IT Jobs", ""],
  "/it-admin/returns": ["Returns & Repairs", ""],
  "/it-admin/audit": ["User Activity", ""],
  "/it-admin/leaves": ["My Leaves", ""],
  "/it-admin/profile": ["My Profile", ""],
};

export default function ItAdminLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();
  const [, setTick] = useState(0);

  if (!isItAdminRole(user?.role) && !isAdminRole(user?.role))
    return <Navigate to="/" replace />;

  const [title, sub] = TITLES[pathname] ?? ["IT Admin", ""];
  const dept = user?.department || "IT";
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
          <span aria-hidden>&times;</span>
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
            <div className="brand-sub">IT ADMINISTRATION</div>
          </div>
        </div>
        <span
          className="portal-tag"
          style={{ background: "rgba(192,20,44,.22)", color: "#F1A7A3" }}
        >
          {isAdminRole(user?.role) ? "ADMIN PREVIEW" : "IT ADMIN"}
        </span>
        <nav className="nav" onClick={() => setTick((t) => t + 1)}>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              {n.icon}
              <span>{n.label}</span>
            </NavLink>
          ))}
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
              <span>{dept}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={requestLogout}>
            Log out
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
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
            <div style={{ minWidth: 0 }}>
              <h1>{title}</h1>
              <div className="sub">{sub}</div>
            </div>
          </div>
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
              <UserMenu profilePath="/it-admin/profile" />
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
