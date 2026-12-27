import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../App";
import DownloadAppLink from "./DownloadAppLink";

const NavIcon = ({ name }) => {
  const props = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  switch (name) {
    case "feed":
      return (
        <svg {...props}>
          <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1V9.5z" />
        </svg>
      );
    case "jobs":
      return (
        <svg {...props}>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
          <path d="M2 12h20" />
        </svg>
      );
    case "alumni":
      return (
        <svg {...props}>
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      );
    case "connections":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "messages":
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "sun":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      );
    case "moon":
      return (
        <svg {...props}>
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      );
    case "menu":
      return (
        <svg {...props}>
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="18" x2="20" y2="18" />
        </svg>
      );
    case "close":
      return (
        <svg {...props}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    default:
      return null;
  }
};

const syncThemeMeta = (dark) => {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", dark ? "#09090B" : "#059669");
  }
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [indicators, setIndicators] = useState({
    hasNewJobs: false,
    hasUnreadMessages: false,
  });

  const [isDark, setIsDark] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    const isDarkMode = savedTheme === "dark";
    if (isDarkMode) {
      document.body.classList.add("dark-mode");
    } else {
      document.body.classList.remove("dark-mode");
    }
    syncThemeMeta(isDarkMode);
    return isDarkMode;
  });

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    const fetchInd = async () => {
      try {
        const res = await axios.get("/api/user/indicators");
        if (active) setIndicators(res.data);
      } catch (err) {}
    };
    fetchInd();
    const intervalId = setInterval(fetchInd, 60000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [user?.id]);

  const doLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  const toggleDarkMode = () => {
    const newMode = !isDark;
    setIsDark(newMode);

    if (newMode) {
      document.body.classList.add("dark-mode");
      localStorage.setItem("theme", "dark");
    } else {
      document.body.classList.remove("dark-mode");
      localStorage.setItem("theme", "light");
    }
    syncThemeMeta(newMode);
  };

  const isRouteActive = (path) => {
    if (path === "/") {
      return location.pathname === "/" || location.pathname.startsWith("/post/");
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const displayName = user?.first_name || user?.firstName || "User";

  const mobileTabs = [
    { to: "/", label: "Feed", icon: "feed" },
    {
      to: "/jobs",
      label: "Jobs",
      icon: "jobs",
      hasDot: indicators.hasNewJobs,
      onClick: () => setIndicators((prev) => ({ ...prev, hasNewJobs: false })),
    },
    { to: "/alumni", label: "Alumni", icon: "alumni" },
    { to: "/connections", label: "Connections", icon: "connections" },
    {
      to: "/messages",
      label: "Messages",
      icon: "messages",
      hasDot: indicators.hasUnreadMessages,
      onClick: () =>
        setIndicators((prev) => ({ ...prev, hasUnreadMessages: false })),
    },
  ];

  return (
    <>
      <header className="navbar-shell">
        <div className="navbar-inner">
          <Link to="/" className="navbar-brand">
            <img
              src="/logo-connectalumni.svg"
              alt="ConnectAlumni Logo"
              className="navbar-brand-logo"
              style={{
                filter: isDark ? "invert(1) brightness(2)" : "none",
              }}
            />
            <span className="navbar-brand-text">
              Connect<span className="navbar-brand-accent">Alumni</span>
            </span>
          </Link>

          <nav className="navbar-desktop-menu" aria-label="Primary Navigation">
            <Link
              to="/"
              className={`nav-link ${isRouteActive("/") ? "active" : ""}`}
            >
              Feed
            </Link>
            <Link
              to="/dashboard"
              className={`nav-link ${
                isRouteActive("/dashboard") ? "active" : ""
              }`}
            >
              Dashboard
            </Link>
            <Link
              to="/alumni"
              className={`nav-link ${isRouteActive("/alumni") ? "active" : ""}`}
            >
              Alumni
            </Link>
            <Link
              to="/connections"
              className={`nav-link ${
                isRouteActive("/connections") ? "active" : ""
              }`}
            >
              Connections
            </Link>
            <Link
              to="/messages"
              onClick={() =>
                setIndicators((prev) => ({ ...prev, hasUnreadMessages: false }))
              }
              className={`nav-link ${
                isRouteActive("/messages") ? "active" : ""
              }`}
            >
              Messages
              {indicators.hasUnreadMessages && <span className="nav-dot" />}
            </Link>
            <Link
              to="/jobs"
              onClick={() =>
                setIndicators((prev) => ({ ...prev, hasNewJobs: false }))
              }
              className={`nav-link ${isRouteActive("/jobs") ? "active" : ""}`}
            >
              Jobs
              {indicators.hasNewJobs && <span className="nav-dot" />}
            </Link>
            {user?.role === "admin" && (
              <Link
                to="/admin"
                className={`nav-link nav-link-admin ${
                  isRouteActive("/admin") ? "active" : ""
                }`}
              >
                Admin Panel
              </Link>
            )}
            <Link
              to="/profile/edit"
              className={`nav-link ${
                isRouteActive("/profile/edit") ? "active" : ""
              }`}
            >
              Profile
            </Link>

            <span className="nav-user-pill">Hi, {displayName}</span>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="theme-toggle-btn"
              aria-label={
                isDark ? "Switch to light mode" : "Switch to dark mode"
              }
              title={isDark ? "Light mode" : "Dark mode"}
            >
              <NavIcon name={isDark ? "sun" : "moon"} />
            </button>

            <button
              type="button"
              onClick={doLogout}
              className="btn-primary navbar-logout-btn"
            >
              Logout
            </button>
          </nav>

          <div className="navbar-mobile-actions">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="theme-toggle-btn"
              aria-label={
                isDark ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              <NavIcon name={isDark ? "sun" : "moon"} />
            </button>
            <button
              type="button"
              className="navbar-hamburger-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <NavIcon name="menu" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="drawer-overlay"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`mobile-drawer ${menuOpen ? "open" : ""}`}
        aria-label="Account and secondary navigation"
        aria-hidden={!menuOpen}
      >
        <div className="drawer-header">
          <div>
            <div style={{ fontWeight: 700, fontSize: "15px" }}>
              Hi, {displayName}
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              {user?.email || "ConnectAlumni Member"}
            </div>
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <NavIcon name="close" />
          </button>
        </div>

        <Link
          to="/dashboard"
          className={`drawer-link ${
            isRouteActive("/dashboard") ? "active" : ""
          }`}
          onClick={() => setMenuOpen(false)}
        >
          <span>Dashboard</span>
        </Link>
        <Link
          to="/profile/edit"
          className={`drawer-link ${
            isRouteActive("/profile/edit") ? "active" : ""
          }`}
          onClick={() => setMenuOpen(false)}
        >
          <span>Edit Profile</span>
        </Link>
        {user?.role === "admin" && (
          <Link
            to="/admin"
            className={`drawer-link ${isRouteActive("/admin") ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
            style={{ color: "var(--danger)", fontWeight: 600 }}
          >
            <span>Admin Panel</span>
          </Link>
        )}

        <button
          type="button"
          onClick={toggleDarkMode}
          className="btn-secondary"
          style={{ width: "100%", justifyContent: "flex-start", marginTop: 8 }}
        >
          <NavIcon name={isDark ? "sun" : "moon"} />
          <span>{isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}</span>
        </button>

        <DownloadAppLink
          variant="button"
          style={{ width: "100%", justifyContent: "flex-start", marginTop: 2 }}
        />

        <button
          type="button"
          onClick={doLogout}
          className="btn-danger"
          style={{ width: "100%", marginTop: "auto" }}
        >
          Logout
        </button>
      </aside>

      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        {mobileTabs.map((tab) => {
          const active = isRouteActive(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              onClick={tab.onClick}
              className={`mobile-bottom-nav-item ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className="mobile-bottom-nav-icon">
                <NavIcon name={tab.icon} />
                {tab.hasDot && <span className="mobile-bottom-nav-dot" />}
              </span>
              <span className="mobile-bottom-nav-label">{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
