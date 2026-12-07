import { ReactNode } from "react";
import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { isAccountsRole, isAdminRole } from "../api/types";
import { useMobileNav } from "./useMobileNav";
import logo from "../assests/logo_red.png";
import { IcDashboard, IcLayers } from "../components/icons";

import UserMenu, { requestLogout } from "../components/UserMenu";
/**
 * Accounts portal — the accounts officer's own section.
 *
 * Same shell, sidebar and colours as every other portal; only the nav entries
 * and the sub-title differ. The client asked for exactly three things here:
 * stock details and its movement history — the Store module's own pages,
 * mounted read-only so both sections always show the same numbers — plus the
 * leave section and the profile section. That is all the nav carries.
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
const IcHistory = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const IcJobs = () => (
  <svg {...iconProps}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />
  </svg>
);
const IcTruckNav = () => (
  <svg {...iconProps}>
    <path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z" />
    <circle cx="7" cy="18" r="1.6" />
    <circle cx="17.5" cy="18" r="1.6" />
  </svg>
);
const IcMailNav = () => (
  <svg {...iconProps}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);
const IcLeave = () => (
  <svg {...iconProps}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M8 3v4M16 3v4M3 11h18" />
    <path d="M9 16l2 2 4-4" />
  </svg>
);

interface LinkItem {
  type: "link";
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}
type NavEntry = LinkItem;

const NAV: NavEntry[] = [
  { type: "link", to: "/accounts", label: "Dashboard", icon: <IcDashboard />, end: true },
  { type: "link", to: "/accounts/my-jobs", label: "My Jobs", icon: <IcJobs /> },
  {
    type: "link",
    to: "/accounts/delivery-requests",
    label: "Delivery Jobs",
    icon: <IcTruckNav />,
  },
  {
    type: "link",
    to: "/accounts/messages",
    label: "Messages",
    icon: <IcMailNav />,
  },
  {
    type: "link",
    to: "/accounts/stock",
    label: "Stock Details",
    icon: <IcLayers />,
    end: true,
  },
  {
    type: "link",
    to: "/accounts/stock/history",
    label: "Stock History",
    icon: <IcHistory />,
  },
  {
    type: "link",
    to: "/accounts/leaves",
    label: "My Leaves",
    icon: <IcLeave />,
  },
  {
    type: "link",
    to: "/accounts/profile",
    label: "My Profile",
    icon: <IcProfile />,
  },
];

const TITLES: Record<string, [string, string]> = {
  "/accounts": ["Dashboard", ""],
  "/accounts/stock": ["Stock Details", ""],
  "/accounts/my-jobs": ["My Jobs", ""],
  "/accounts/delivery-requests": ["Delivery Jobs", ""],
  "/accounts/messages": ["Messages", ""],
  "/accounts/stock/history": ["Stock History", ""],
  "/accounts/leaves": ["My Leaves", ""],
  "/accounts/profile": ["My Profile", ""],
};

export default function AccountsLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();

  if (!isAccountsRole(user?.role) && !isAdminRole(user?.role))
    return <Navigate to="/" replace />;

  const [title, sub] = TITLES[pathname] ?? ["Accounts", ""];
  const dept = user?.department || "Accounts";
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
            <div className="brand-sub">ACCOUNTS</div>
          </div>
        </div>
        <span
          className="portal-tag"
          style={{ background: "rgba(192,20,44,.22)", color: "#F1A7A3" }}
        >
          {isAdminRole(user?.role) ? "ADMIN PREVIEW" : "ACCOUNTS"}
        </span>
        <nav className="nav">
          {NAV.map((entry) => (
            <NavLink key={entry.to} to={entry.to} end={entry.end}>
              {entry.icon}
              <span>{entry.label}</span>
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
              <UserMenu profilePath="/accounts/profile" />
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
