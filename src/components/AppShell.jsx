// src/components/AppShell.jsx
import React, { useState, useEffect, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../App";
import {
  Avatar,
  IconHome,
  IconBriefcase,
  IconUsers,
  IconNetwork,
  IconMessage,
  IconCalendar,
  IconLayout,
  IconUser,
  IconShield,
  IconSparkles,
  IconPlus,
  IconSun,
  IconMoon,
  IconLogOut,
  IconSettings,
  IconMenu,
  IconX,
  IconCheckVerified,
  IconRefresh,
} from "./Icons";
import AISettingsModal from "./AISettingsModal";
import { getAIConfig, saveAIConfig, rankMentorMatches } from "../services/aiEngine";
import {
  getNavIndicators,
  getAlumniDirectory,
  getEvents,
  simulateLiveFeedPulse,
  updateEventRSVP,
} from "../services/dataService";

const TOP_COMPANIES = [
  { name: "Google", count: 14, tag: "Cloud & Core" },
  { name: "Microsoft", count: 11, tag: "Azure & AI" },
  { name: "Razorpay", count: 9, tag: "Fintech" },
  { name: "Atlassian", count: 7, tag: "Remote" },
  { name: "TCS", count: 42, tag: "Digital & Prime" },
];

const TRENDING_TOPICS = [
  { label: "Google Cloud 2026 Referrals", tag: "Hiring & Referrals", count: "34 posts" },
  { label: "Off-Campus SDE Playbook", tag: "Mentorship", count: "21 posts" },
  { label: "YC & Startup Founding Roles", tag: "Tech & Startups", count: "15 posts" },
  { label: "CEC Winter HackFest 2026", tag: "Campus News", count: "19 posts" },
];

const AppShell = ({ children, wideMode = false }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isDark, setIsDark] = useState(() => localStorage.getItem("theme") === "dark");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showAISettings, setShowAISettings] = useState(false);
  const [aiConfig, setAIConfig] = useState(() => getAIConfig());
  const [simulating, setSimulating] = useState(false);

  const [indicators, setIndicators] = useState({ unreadMessages: 0, pendingRequests: 0, activeJobs: 0 });
  const [topMatch, setTopMatch] = useState(null);
  const [upcomingEvents, setUpcomingEvents] = useState([]);

  const refreshContextRail = useCallback(async () => {
    setIndicators(getNavIndicators());
    setUpcomingEvents(getEvents().slice(0, 2));
    try {
      const alumni = await getAlumniDirectory();
      const ranked = rankMentorMatches(alumni, user);
      setTopMatch(ranked[0] || null);
    } catch {}
  }, [user]);

  useEffect(() => {
    refreshContextRail();
    const handler = () => refreshContextRail();
    window.addEventListener("ca:data-updated", handler);
    return () => window.removeEventListener("ca:data-updated", handler);
  }, [refreshContextRail]);

  // Global Auto-Stream interval when enabled
  useEffect(() => {
    if (!aiConfig.autoStream) return;
    const timer = setInterval(() => {
      const res = simulateLiveFeedPulse();
      if (res?.type === "post") {
        toast("ConnectAI: New alumni post added to feed", { icon: "✨", duration: 2500 });
      }
    }, 22000);
    return () => clearInterval(timer);
  }, [aiConfig.autoStream]);

  const toggleDarkMode = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.body.classList.add("dark-mode");
      localStorage.setItem("theme", "dark");
    } else {
      document.body.classList.remove("dark-mode");
      localStorage.setItem("theme", "light");
    }
  };

  const toggleAutoStream = () => {
    const next = saveAIConfig({ autoStream: !aiConfig.autoStream });
    setAIConfig(next);
    toast.success(next.autoStream ? "AI Live Stream enabled" : "AI Live Stream paused");
  };

  const handleSimulatePulse = () => {
    setSimulating(true);
    setTimeout(() => {
      const result = simulateLiveFeedPulse();
      setSimulating(false);
      if (result?.type === "post") toast.success("ConnectAI generated a new alumni post!");
      else if (result?.type === "comment") toast.success("ConnectAI simulated a new alumni reply!");
      else toast.success("ConnectAI synced live community engagement!");
    }, 350);
  };

  const handleQuickRSVP = (eventId, currentStatus) => {
    const nextStatus = currentStatus === "going" ? null : "going";
    updateEventRSVP(eventId, nextStatus);
    toast.success(nextStatus ? "RSVP confirmed!" : "RSVP removed");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { path: "/", label: "Home Feed", icon: <IconHome /> },
    {
      path: "/jobs",
      label: "Jobs & Referrals",
      icon: <IconBriefcase />,
      badge: indicators.activeJobs > 0 ? indicators.activeJobs : null,
    },
    { path: "/alumni", label: "Alumni Directory", icon: <IconUsers /> },
    {
      path: "/connections",
      label: "My Network",
      icon: <IconNetwork />,
      badge: indicators.pendingRequests > 0 ? indicators.pendingRequests : null,
    },
    {
      path: "/messages",
      label: "Messages",
      icon: <IconMessage />,
      badge: indicators.unreadMessages > 0 ? indicators.unreadMessages : null,
      urgent: true,
    },
    { path: "/events", label: "Events & Reunions", icon: <IconCalendar /> },
    { path: "/dashboard", label: "Dashboard", icon: <IconLayout /> },
    { path: "/profile/edit", label: "Profile", icon: <IconUser /> },
  ];

  if (user?.role === "admin") {
    navItems.push({ path: "/admin", label: "Admin Panel", icon: <IconShield /> });
  }

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/" || location.pathname.startsWith("/post/");
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const renderNavLinks = (onClickExtra) => (
    <div className="rail-nav-list">
      {navItems.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          onClick={onClickExtra}
          className={`rail-nav-item ${isActive(item.path) ? "active" : ""}`}
        >
          <span className="rail-nav-left">
            {item.icon}
            <span>{item.label}</span>
          </span>
          {item.badge ? (
            <span
              className="rail-badge"
              style={item.urgent ? { background: "var(--danger)" } : undefined}
            >
              {item.badge}
            </span>
          ) : null}
        </Link>
      ))}
    </div>
  );

  return (
    <>
      {showAISettings && (
        <AISettingsModal
          onClose={() => setShowAISettings(false)}
          onConfigChange={(cfg) => setAIConfig(cfg)}
        />
      )}

      {/* MOBILE TOPBAR */}
      <header className="mobile-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={() => setDrawerOpen(true)}
            className="btn-ghost"
            style={{ padding: 6 }}
            aria-label="Open menu"
          >
            <IconMenu />
          </button>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-main)", fontWeight: 700, fontSize: 16 }}>
            <img
              src="/logo-connectalumni.svg"
              alt="ConnectAlumni"
              style={{ width: 26, height: 26, filter: isDark ? "invert(1) brightness(2)" : "none" }}
            />
            <span className="font-display">ConnectAlumni</span>
          </Link>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button
            onClick={() => setShowAISettings(true)}
            className="btn-ai"
            style={{ padding: "5px 9px", fontSize: 11.5 }}
          >
            <span className="live-dot" /> AI
          </button>
          <button onClick={toggleDarkMode} className="btn-ghost" style={{ padding: 6 }} aria-label="Toggle theme">
            {isDark ? <IconSun /> : <IconMoon />}
          </button>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {drawerOpen && <div className="drawer-overlay" onClick={() => setDrawerOpen(false)} />}
      <aside className={`mobile-drawer ${drawerOpen ? "open" : ""}`}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <span className="font-display" style={{ fontWeight: 800, fontSize: 16 }}>ConnectAlumni</span>
          <button onClick={() => setDrawerOpen(false)} className="btn-ghost"><IconX /></button>
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>{renderNavLinks(() => setDrawerOpen(false))}</div>
        <button
          onClick={() => {
            setDrawerOpen(false);
            handleLogout();
          }}
          className="btn-danger"
          style={{ width: "100%", marginTop: 8 }}
        >
          <IconLogOut /> Sign Out
        </button>
      </aside>

      {/* DESKTOP 3-COLUMN SHELL */}
      <div className="app-shell">
        {/* LEFT NAVIGATION RAIL */}
        <aside className="left-rail">
          <div>
            <Link
              to="/"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "4px 10px 16px",
                color: "var(--text-main)",
              }}
            >
              <img
                src="/logo-connectalumni.svg"
                alt="ConnectAlumni"
                style={{ width: 32, height: 32, filter: isDark ? "invert(1) brightness(2)" : "none" }}
              />
              <div>
                <div className="font-display" style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.1 }}>
                  Connect<span style={{ color: "var(--primary)" }}>Alumni</span>
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 500 }}>CEC Network</div>
              </div>
            </Link>

            {renderNavLinks()}

            <button
              onClick={() => navigate("/?compose=1")}
              className="btn-primary"
              style={{ width: "100%", marginTop: 14, padding: "10px 14px", borderRadius: 10 }}
            >
              <IconPlus /> Create Post
            </button>

            {/* Sync AI Live Feed Indicator */}
            <button
              onClick={() => setShowAISettings(true)}
              className="surface-subtle"
              style={{
                width: "100%",
                marginTop: 10,
                padding: "9px 12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                cursor: "pointer",
                color: "var(--text-main)",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="live-dot" style={{ background: aiConfig.autoStream ? "var(--emerald)" : "var(--primary)" }} />
                <span>{aiConfig.autoStream ? "Sync AI Live: ON" : "ConnectAI Ready"}</span>
              </span>
              <IconSettings size={14} />
            </button>
          </div>

          {/* BOTTOM USER + THEME */}
          <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 8px", marginBottom: 8 }}>
              <button onClick={toggleDarkMode} className="btn-ghost" style={{ padding: "5px 8px", fontSize: 12.5 }}>
                {isDark ? <IconSun size={15} /> : <IconMoon size={15} />}
                <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
              </button>
              <button onClick={handleLogout} className="btn-ghost" style={{ padding: "5px 8px", fontSize: 12.5, color: "var(--danger)" }} title="Sign out">
                <IconLogOut size={15} />
              </button>
            </div>

            <Link
              to="/profile/edit"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px",
                borderRadius: 10,
                color: "var(--text-main)",
                background: "var(--surface-subtle)",
                border: "1px solid var(--border-color)",
              }}
            >
              <Avatar firstName={user?.first_name} lastName={user?.last_name} size={34} seed={user?.id} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user?.first_name} {user?.last_name}
                  <IconCheckVerified size={13} />
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  Batch {user?.passout_year || "2026"} • {user?.branch || "CEC"}
                </div>
              </div>
            </Link>
          </div>
        </aside>

        {/* CENTER DYNAMIC STREAM */}
        <main className={`center-stream ${wideMode ? "wide-mode" : ""}`}>
          {children}
        </main>

        {/* RIGHT CONTEXT RAIL */}
        {!wideMode && (
          <aside className="right-rail">
            {/* ConnectAI Control Card */}
            <div className="card" style={{ marginBottom: 0, padding: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, fontWeight: 700, fontSize: 13.5 }}>
                  <IconSparkles size={15} />
                  <span>ConnectAI Engine</span>
                </div>
                <span className="badge badge-emerald" style={{ fontSize: 10.5 }}>
                  <span className="live-dot" style={{ width: 6, height: 6 }} />
                  {aiConfig.provider === "simulation" ? "Smart Sim" : aiConfig.provider.toUpperCase()}
                </span>
              </div>
              <p style={{ margin: "0 0 10px 0", fontSize: 12, color: "var(--text-muted)", lineHeight: 1.45 }}>
                Autonomous engine generating alumni referrals, live discussions & career insights.
              </p>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  onClick={handleSimulatePulse}
                  disabled={simulating}
                  className="btn-primary"
                  style={{ flex: 1, fontSize: 12, padding: "7px 10px" }}
                >
                  <IconRefresh size={13} spinning={simulating} />
                  {simulating ? "Syncing..." : "Simulate Activity"}
                </button>
                <button
                  onClick={toggleAutoStream}
                  className="btn-secondary"
                  style={{
                    fontSize: 12,
                    padding: "7px 10px",
                    borderColor: aiConfig.autoStream ? "var(--emerald)" : undefined,
                    color: aiConfig.autoStream ? "var(--emerald)" : undefined,
                  }}
                >
                  {aiConfig.autoStream ? "Live: ON" : "Auto"}
                </button>
              </div>
            </div>

            {/* Trending Discussions */}
            <div className="card" style={{ marginBottom: 0, padding: 14 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>Trending Discussions</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {TRENDING_TOPICS.map((topic) => (
                  <button
                    key={topic.label}
                    onClick={() => navigate(`/?category=${encodeURIComponent(topic.tag)}`)}
                    style={{
                      textAlign: "left",
                      background: "transparent",
                      border: "none",
                      padding: "6px 8px",
                      borderRadius: 8,
                      cursor: "pointer",
                      transition: "background 0.15s",
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.background = "var(--surface-subtle)")}
                    onMouseOut={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <div style={{ fontSize: 11, color: "var(--primary)", fontWeight: 600 }}>{topic.tag}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)", margin: "2px 0" }}>
                      {topic.label}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{topic.count}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* AI Career Match */}
            {topMatch && (
              <div className="card" style={{ marginBottom: 0, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5 }}>AI Career Match</span>
                  <span className="badge badge-indigo">{topMatch.matchScore}% match</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <Avatar firstName={topMatch.first_name} lastName={topMatch.last_name} size={36} seed={topMatch.id} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>
                      {topMatch.first_name} {topMatch.last_name}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {topMatch.headline}
                    </div>
                  </div>
                </div>
                <p style={{ margin: "0 0 10px 0", fontSize: 11.5, color: "var(--text-muted)", lineHeight: 1.4 }}>
                  <strong style={{ color: "var(--text-secondary)" }}>Why:</strong> {topMatch.matchReason}
                </p>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => navigate(`/alumni/${topMatch.id}`)}
                    className="btn-secondary"
                    style={{ flex: 1, fontSize: 12, padding: "6px 8px" }}
                  >
                    Profile
                  </button>
                  <button
                    onClick={() => navigate(`/messages?userId=${topMatch.id}`)}
                    className="btn-primary"
                    style={{ flex: 1, fontSize: 12, padding: "6px 8px" }}
                  >
                    Message
                  </button>
                </div>
              </div>
            )}

            {/* Upcoming Alumni Meetups */}
            <div className="card" style={{ marginBottom: 0, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>Upcoming Meetups</span>
                <Link to="/events" style={{ fontSize: 12, fontWeight: 600 }}>All</Link>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {upcomingEvents.map((ev) => (
                  <div key={ev.id} className="surface-subtle" style={{ padding: "10px 11px" }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 3 }}>{ev.title}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 8 }}>{ev.date}</div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{ev.attendees} going</span>
                      <button
                        onClick={() => handleQuickRSVP(ev.id, ev.rsvpStatus)}
                        className={ev.rsvpStatus === "going" ? "btn-ai" : "btn-secondary"}
                        style={{ padding: "4px 9px", fontSize: 11 }}
                      >
                        {ev.rsvpStatus === "going" ? "✓ Going" : "RSVP"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Alumni at Top Companies */}
            <div className="card" style={{ marginBottom: 0, padding: 14 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>Alumni at Top Companies</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {TOP_COMPANIES.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => navigate(`/alumni?company=${encodeURIComponent(c.name)}`)}
                    className="pill-tab"
                    style={{ fontSize: 11.5, padding: "5px 10px" }}
                  >
                    <span>{c.name}</span>
                    <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>{c.count}</span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* MOBILE BOTTOM NAV */}
      <nav className="mobile-bottom-nav">
        <Link to="/" className="btn-ghost" style={{ color: isActive("/") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10 }}>
          <IconHome size={19} />
          <span>Feed</span>
        </Link>
        <Link to="/jobs" className="btn-ghost" style={{ color: isActive("/jobs") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10 }}>
          <IconBriefcase size={19} />
          <span>Jobs</span>
        </Link>
        <Link to="/alumni" className="btn-ghost" style={{ color: isActive("/alumni") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10 }}>
          <IconUsers size={19} />
          <span>Alumni</span>
        </Link>
        <Link to="/messages" className="btn-ghost" style={{ color: isActive("/messages") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10, position: "relative" }}>
          <IconMessage size={19} />
          <span>Inbox</span>
          {indicators.unreadMessages > 0 && (
            <span style={{ position: "absolute", top: 4, right: 10, width: 7, height: 7, borderRadius: "50%", background: "var(--danger)" }} />
          )}
        </Link>
        <Link to="/events" className="btn-ghost" style={{ color: isActive("/events") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10 }}>
          <IconCalendar size={19} />
          <span>Events</span>
        </Link>
      </nav>
    </>
  );
};

export default AppShell;
