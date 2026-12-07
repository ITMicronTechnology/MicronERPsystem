import { ReactNode, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { isAdminRole, isLogisticsRole } from "../api/types";
import { useMobileNav } from "./useMobileNav";
import { get } from "../api/client";
import { LogisticsDashboard } from "../api/logisticsTypes";
import logo from "../assests/logo_red.png";
import {
  IcDashboard,
  IcLayers,
  IcClipboard,
  IcTruck,
  IcTrendUp,
  IcTransfer,
} from "../components/icons";

import UserMenu, { requestLogout } from "../components/UserMenu";
import { IcMessage } from "../components/icons";
/**
 * Logistics portal — the delivery officer's own section.
 *
 * Same shell, sidebar and colours as the other portals; only the nav entries
 * differ. "My Jobs" carries a red count badge whenever Admin or the IT
 * department have jobs waiting in the officer's queue.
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
    <polyline points="9 6 15 12 9 18" />
  </svg>
);

interface LinkItem {
  type: "link";
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
  badge?: boolean;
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
    to: "/logistics",
    label: "Dashboard",
    icon: <IcDashboard />,
    end: true,
  },
  {
    type: "link",
    to: "/logistics/my-jobs",
    label: "My Jobs",
    icon: <IcClipboard />,
    badge: true,
  },
  {
    type: "group",
    key: "stock",
    label: "Stocks",
    icon: <IcLayers />,
    children: [
      { to: "/logistics/stock", label: "Stock List", end: true },
      { to: "/logistics/stock/history", label: "Stock History" },
    ],
  },
  {
    type: "link",
    to: "/logistics/mileage",
    label: "Daily Mileage",
    icon: <IcTrendUp />,
  },
  {
    type: "link",
    to: "/logistics/delivery",
    label: "Delivery Advice",
    icon: <IcTruck />,
  },
  {
    type: "link",
    to: "/logistics/returns",
    label: "Returns",
    icon: <IcTransfer />,
  },
  {
    type: "link",
    to: "/logistics/leaves",
    label: "My Leaves",
    icon: <IcLeave />,
  },
  {
    type: "link",
    to: "/logistics/messages",
    label: "Messages",
    icon: <IcMessage />,
  },
  {
    type: "link",
    to: "/logistics/profile",
    label: "My Profile",
    icon: <IcProfile />,
  },
];

const TITLES: Record<string, [string, string]> = {
  "/logistics/messages": ["Messages", ""],
  "/logistics": ["Logistics Dashboard", ""],
  "/logistics/my-jobs": ["My Jobs", ""],
  "/logistics/stock": ["Stock", ""],
  "/logistics/stock/history": ["Stock History", ""],
  "/logistics/mileage": ["Daily Mileage", ""],
  "/logistics/delivery": ["Delivery Advice", ""],
  "/logistics/returns": ["Returns", ""],
  "/logistics/leaves": ["My Leaves", ""],
  "/logistics/profile": ["My Profile", ""],
};

export default function LogisticsLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { open, setOpen } = useMobileNav();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      for (const entry of NAV) {
        if (
          entry.type === "group" &&
          entry.children.some(
            (c) => pathname === c.to || pathname.startsWith(c.to + "/"),
          )
        ) {
          next[entry.key] = true;
        }
      }
      return next;
    });
  }, [pathname]);

  /* Red badge count: jobs Admin or IT sent that are still waiting. Refreshed
   * on navigation so it clears once the officer works through them. */
  useEffect(() => {
    let cancelled = false;
    get<LogisticsDashboard>("/api/logistics/dashboard")
      .then((d) => {
        if (!cancelled) setWaiting(d.newFromAdminOrIt);
      })
      .catch(() => {
        /* the badge is decoration — never block the portal on it */
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (!isLogisticsRole(user?.role) && !isAdminRole(user?.role))
    return <Navigate to="/" replace />;

  const [title, sub] = TITLES[pathname] ?? ["Logistics", ""];
  const dept = user?.department || "Logistics";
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
            <div className="brand-sub">LOGISTICS &amp; DELIVERY</div>
          </div>
        </div>
        <span
          className="portal-tag"
          style={{ background: "rgba(192,20,44,.22)", color: "#F1A7A3" }}
        >
          {isAdminRole(user?.role) ? "ADMIN PREVIEW" : "LOGISTICS"}
        </span>
        <nav className="nav">
          {NAV.map((entry) => {
            if (entry.type === "link") {
              return (
                <NavLink key={entry.to} to={entry.to} end={entry.end}>
                  {entry.icon}
                  <span>{entry.label}</span>
                  {entry.badge && waiting > 0 && (
                    <span
                      title={`${waiting} job(s) from Admin or IT waiting`}
                      style={{
                        marginLeft: "auto",
                        minWidth: 18,
                        height: 18,
                        padding: "0 5px",
                        borderRadius: 99,
                        background: "var(--accent)",
                        color: "#fff",
                        fontSize: 10.5,
                        fontWeight: 800,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      {waiting}
                    </span>
                  )}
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
                <button
                  type="button"
                  className="nav-group-btn"
                  onClick={() => toggleGroup(entry.key)}
                  aria-expanded={isOpen}
                >
                  {entry.icon}
                  <span>{entry.label}</span>
                  <span className={`nav-chevron-wrap${isOpen ? " open" : ""}`}>
                    <IcChevron />
                  </span>
                </button>
                <div className={`nav-sub${isOpen ? " open" : ""}`}>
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
              <UserMenu profilePath="/logistics/profile" />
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
