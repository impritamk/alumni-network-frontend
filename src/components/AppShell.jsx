// src/components/AppShell.jsx
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../App";
import {
  Avatar,
  IconHome,
  IconBriefcase,
  IconUsers,
  IconNetwork,
  IconMessage,
  IconLayout,
  IconUser,
  IconShield,
  IconSparkles,
  IconPlus,
  IconSun,
  IconMoon,
  IconLogOut,
  IconMenu,
  IconX,
} from "./Icons";
import { isGeminiConfigured, getProfileMatchSummary } from "../utils/connectAi";

const STOP_WORDS = new Set([
  "about", "after", "again", "against", "because", "before", "being", "between",
  "could", "during", "every", "first", "found", "great", "having", "hello", "heres",
  "https", "looking", "network", "other", "please", "really", "share", "should",
  "since", "someone", "something", "still", "thank", "thanks", "their", "there",
  "these", "thing", "think", "those", "through", "today", "using", "where", "which",
  "while", "would", "years", "youre", "alumni", "connectalumni",
]);

const extractTrendingFromPosts = (posts) => {
  if (!Array.isArray(posts) || posts.length === 0) return [];
  const counts = {};
  posts.forEach((p) => {
    const text = p.content || "";
    const hashtags = text.match(/#[A-Za-z0-9_]{2,24}/g) || [];
    hashtags.forEach((tag) => {
      counts[tag] = (counts[tag] || 0) + 2;
    });
    const words = text
      .replace(/https?:\/\/\S+/g, "")
      .toLowerCase()
      .match(/\b[a-z]{5,18}\b/g) || [];
    const seen = new Set();
    words.forEach((w) => {
      if (!STOP_WORDS.has(w) && !seen.has(w)) {
        seen.add(w);
        counts[w] = (counts[w] || 0) + 1;
      }
    });
  });

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([label, count]) => ({ label, count }));
};

const AppShell = ({ children, wideMode = false }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isDark, setIsDark] = useState(() => localStorage.getItem("theme") === "dark");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [indicators, setIndicators] = useState({ hasNewJobs: false, hasUnreadMessages: false });
  const [pendingCount, setPendingCount] = useState(0);
  const [railPosts, setRailPosts] = useState([]);
  const [suggestedAlumni, setSuggestedAlumni] = useState([]);

  const fetchRailData = useCallback(async () => {
    if (!user) return;
    try {
      const [indRes, pendRes, postsRes, dirRes] = await Promise.allSettled([
        axios.get("/api/user/indicators"),
        axios.get("/api/connections/pending-requests"),
        axios.get("/api/posts?sort=top&page=1&limit=15"),
        axios.get("/api/users/directory?limit=6"),
      ]);

      if (indRes.status === "fulfilled" && indRes.value?.data) {
        setIndicators(indRes.value.data);
      }
      if (pendRes.status === "fulfilled" && pendRes.value?.data) {
        setPendingCount(pendRes.value.data.count || pendRes.value.data.pending?.length || 0);
      }
      if (postsRes.status === "fulfilled" && Array.isArray(postsRes.value?.data?.posts)) {
        setRailPosts(postsRes.value.data.posts);
      }
      if (dirRes.status === "fulfilled" && Array.isArray(dirRes.value?.data?.users)) {
        const peers = dirRes.value.data.users
          .filter((u) => String(u.id) !== String(user.id))
          .slice(0, 3);
        setSuggestedAlumni(peers);
      }
    } catch {
      // Keep UI resilient if any background poll fails
    }
  }, [user]);

  useEffect(() => {
    fetchRailData();
    const interval = setInterval(fetchRailData, 60000);
    return () => clearInterval(interval);
  }, [fetchRailData]);

  const trendingKeywords = useMemo(() => extractTrendingFromPosts(railPosts), [railPosts]);
  const topPosts = useMemo(() => railPosts.slice(0, 2), [railPosts]);
  const geminiReady = isGeminiConfigured();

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
      dot: indicators.hasNewJobs,
      onClick: () => setIndicators((prev) => ({ ...prev, hasNewJobs: false })),
    },
    { path: "/alumni", label: "Alumni Directory", icon: <IconUsers /> },
    {
      path: "/connections",
      label: "My Network",
      icon: <IconNetwork />,
      badge: pendingCount > 0 ? pendingCount : null,
    },
    {
      path: "/messages",
      label: "Messages",
      icon: <IconMessage />,
      dot: indicators.hasUnreadMessages,
      onClick: () => setIndicators((prev) => ({ ...prev, hasUnreadMessages: false })),
    },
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

  const renderNavLinks = (closeDrawer) => (
    <div className="rail-nav-list">
      {navItems.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          onClick={() => {
            if (item.onClick) item.onClick();
            if (closeDrawer) closeDrawer();
          }}
          className={`rail-nav-item ${isActive(item.path) ? "active" : ""}`}
        >
          <span className="rail-nav-left">
            {item.icon}
            <span>{item.label}</span>
          </span>
          {item.badge ? (
            <span className="rail-badge">{item.badge}</span>
          ) : item.dot ? (
            <span className="rail-badge dot" />
          ) : null}
        </Link>
      ))}
    </div>
  );

  return (
    <>
      {/* MOBILE TOPBAR */}
      <header className="mobile-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => setDrawerOpen(true)} className="btn-ghost" style={{ padding: 6 }} aria-label="Open menu">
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
        <button onClick={toggleDarkMode} className="btn-ghost" style={{ padding: 6 }} aria-label="Toggle theme">
          {isDark ? <IconSun /> : <IconMoon />}
        </button>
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
          <IconLogOut /> Logout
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
                <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 500 }}>
                  {user?.college_name || "Alumni Network"}
                </div>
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
          </div>

          <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 8px", marginBottom: 8 }}>
              <button onClick={toggleDarkMode} className="btn-ghost" style={{ padding: "5px 8px", fontSize: 12.5 }}>
                {isDark ? <IconSun size={15} /> : <IconMoon size={15} />}
                <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
              </button>
              <button onClick={handleLogout} className="btn-ghost" style={{ padding: "5px 8px", fontSize: 12.5, color: "var(--danger)" }} title="Logout">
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
                <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user?.first_name} {user?.last_name}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user?.passout_year ? `Batch ${user.passout_year}` : user?.headline || "Profile"}
                </div>
              </div>
            </Link>
          </div>
        </aside>

        {/* CENTER STREAM */}
        <main className={`center-stream ${wideMode ? "wide-mode" : ""}`}>
          {children}
        </main>

        {/* RIGHT CONTEXT RAIL */}
        {!wideMode && (
          <aside className="right-rail">
            {/* ConnectAI Co-Pilot Card */}
            <div className="card" style={{ marginBottom: 0, padding: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, fontWeight: 700, fontSize: 13.5 }}>
                  <IconSparkles size={15} />
                  <span>ConnectAI Co-Pilot</span>
                </div>
                <span className={`badge ${geminiReady ? "badge-emerald" : "badge-indigo"}`} style={{ fontSize: 10.5 }}>
                  {geminiReady ? "Gemini Ready" : "Smart Assist"}
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "var(--text-muted)", lineHeight: 1.45 }}>
                AI tools are embedded in your composer, job poster, directory cards, and message box.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                <button onClick={() => navigate("/?compose=1")} className="pill-tab" style={{ fontSize: 11.5, padding: "4px 9px" }}>
                  ✨ Polish Post
                </button>
                <button onClick={() => navigate("/jobs")} className="pill-tab" style={{ fontSize: 11.5, padding: "4px 9px" }}>
                  ✨ Auto-Fill Job
                </button>
                <button onClick={() => navigate("/alumni")} className="pill-tab" style={{ fontSize: 11.5, padding: "4px 9px" }}>
                  ✨ Icebreaker
                </button>
              </div>
            </div>

            {/* Trending from Real Feed Data */}
            <div className="card" style={{ marginBottom: 0, padding: 14 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>Trending in Feed</div>
              {topPosts.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)" }}>
                  No discussions yet. Start a conversation on the feed!
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {trendingKeywords.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 4 }}>
                      {trendingKeywords.map((kw) => (
                        <button
                          key={kw.label}
                          onClick={() => navigate(`/?search=${encodeURIComponent(kw.label.replace(/^#/, ""))}`)}
                          className="badge badge-indigo"
                          style={{ cursor: "pointer" }}
                        >
                          {kw.label.startsWith("#") ? kw.label : `#${kw.label}`}
                        </button>
                      ))}
                    </div>
                  )}
                  {topPosts.map((p) => (
                    <Link
                      key={p.id}
                      to={`/post/${p.id}`}
                      className="surface-subtle"
                      style={{ padding: "8px 10px", display: "block", color: "var(--text-main)" }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 600 }}>
                        {p.first_name} {p.last_name}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: "var(--text-muted)",
                          marginTop: 2,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {p.content}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                        {p.like_count || 0} likes • {p.comments?.length || 0} comments
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Quick-Connect Alumni from Real Directory */}
            <div className="card" style={{ marginBottom: 0, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>Alumni Directory</span>
                <Link to="/alumni" style={{ fontSize: 12, fontWeight: 600 }}>View All</Link>
              </div>
              {suggestedAlumni.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: "var(--text-muted)" }}>
                  Explore the directory to find batchmates and seniors.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {suggestedAlumni.map((person) => {
                    const matchTag = getProfileMatchSummary(person, user);
                    return (
                      <div key={person.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <Link
                          to={`/alumni/${person.id}`}
                          style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0, color: "var(--text-main)", flex: 1 }}
                        >
                          <Avatar firstName={person.first_name} lastName={person.last_name} size={32} seed={person.id} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {person.first_name} {person.last_name}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {matchTag || person.headline || (person.passout_year ? `Batch ${person.passout_year}` : "Alumni")}
                            </div>
                          </div>
                        </Link>
                        <Link to={`/alumni/${person.id}`} className="btn-secondary" style={{ padding: "4px 9px", fontSize: 11.5 }}>
                          View
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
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
        <Link to="/jobs" className="btn-ghost" style={{ color: isActive("/jobs") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10, position: "relative" }}>
          <IconBriefcase size={19} />
          <span>Jobs</span>
          {indicators.hasNewJobs && <span style={{ position: "absolute", top: 4, right: 10, width: 7, height: 7, borderRadius: "50%", background: "var(--danger)" }} />}
        </Link>
        <Link to="/alumni" className="btn-ghost" style={{ color: isActive("/alumni") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10 }}>
          <IconUsers size={19} />
          <span>Alumni</span>
        </Link>
        <Link to="/connections" className="btn-ghost" style={{ color: isActive("/connections") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10 }}>
          <IconNetwork size={19} />
          <span>Network</span>
        </Link>
        <Link to="/messages" className="btn-ghost" style={{ color: isActive("/messages") ? "var(--primary)" : "var(--text-muted)", flexDirection: "column", gap: 2, fontSize: 10, position: "relative" }}>
          <IconMessage size={19} />
          <span>Inbox</span>
          {indicators.hasUnreadMessages && <span style={{ position: "absolute", top: 4, right: 10, width: 7, height: 7, borderRadius: "50%", background: "var(--danger)" }} />}
        </Link>
      </nav>
    </>
  );
};

export default AppShell;
