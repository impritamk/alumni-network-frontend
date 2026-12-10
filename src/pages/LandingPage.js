// src/pages/LandingPage.js
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { IconSun, IconMoon, IconSparkles, IconCheckVerified } from "../components/Icons";

const LandingPage = ({ onExploreAsGuest }) => {
  const [isDark, setIsDark] = useState(() => localStorage.getItem("theme") === "dark");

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

  return (
    <div style={{ maxWidth: 1120, margin: "0 auto", padding: "18px 20px 64px" }}>
      {/* Top Navbar */}
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: 16,
          borderBottom: "1px solid var(--border-color)",
          marginBottom: 48,
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img
            src="/logo-connectalumni.svg"
            alt="ConnectAlumni"
            style={{ width: 34, height: 34, filter: isDark ? "invert(1) brightness(2)" : "none" }}
          />
          <span className="font-display" style={{ fontSize: 19, fontWeight: 800 }}>
            Connect<span style={{ color: "var(--primary)" }}>Alumni</span>
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={toggleDarkMode} className="btn-ghost" aria-label="Toggle theme">
            {isDark ? <IconSun /> : <IconMoon />}
          </button>
          <Link to="/login" className="btn-secondary">Sign In</Link>
          <Link to="/register" className="btn-primary">Join Network</Link>
        </div>
      </header>

      {/* Hero */}
      <section style={{ textAlign: "center", maxWidth: 760, margin: "0 auto 56px" }}>
        <span className="badge badge-indigo" style={{ padding: "6px 12px", marginBottom: 18 }}>
          <IconSparkles size={13} /> Powered by ConnectAI • Chaibasa Engineering College
        </span>

        <h1
          className="font-display"
          style={{
            fontSize: "clamp(34px, 5vw, 54px)",
            lineHeight: 1.1,
            fontWeight: 800,
            margin: "0 0 16px",
            letterSpacing: "-0.03em",
          }}
        >
          Your Campus Network,{" "}
          <span style={{ color: "var(--primary)" }}>Reimagined.</span>
        </h1>

        <p style={{ fontSize: 17, color: "var(--text-muted)", lineHeight: 1.6, margin: "0 auto 28px", maxWidth: 620 }}>
          Connect with verified CEC alumni at Google, Microsoft, Razorpay, Atlassian, and fast-growing startups. Unlock warm referrals, AI-crafted outreach, and live mentorship.
        </p>

        <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
          <button onClick={onExploreAsGuest} className="btn-primary" style={{ padding: "12px 24px", fontSize: 15 }}>
            <IconSparkles size={16} /> Launch Interactive Workspace
          </button>
          <Link to="/register" className="btn-secondary" style={{ padding: "12px 24px", fontSize: 15 }}>
            Create Alumni Account
          </Link>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid-3" style={{ marginBottom: 48 }}>
        {[
          {
            badge: "ConnectAI Feed",
            title: "Autonomous Alumni Stream",
            desc: "Real-time referral alerts, startup milestones, interview breakdowns, and AI post polishing.",
          },
          {
            badge: "Smart Referrals",
            title: "Off-Campus & Referral Board",
            desc: "Trackable referral requests, batch eligibility tags, tech stacks, and AI-drafted pitch notes.",
          },
          {
            badge: "AI Co-Pilot",
            title: "Icebreakers & Mentor Match",
            desc: "Ranked mentor matching with clear explanations plus 1-click personalized outreach DMs.",
          },
          {
            badge: "Live Inbox",
            title: "Direct Messaging + Smart Replies",
            desc: "Clean split-pane chat with typing indicators and contextual AI reply suggestions.",
          },
          {
            badge: "Events & Reunions",
            title: "Chapter Meetups & Tech Talks",
            desc: "Interactive RSVPs, .ics calendar invites, and AI-generated event summaries & agendas.",
          },
          {
            badge: "Verified Network",
            title: "Portfolio & Batch Identity",
            desc: "Minimalist verified cards showcasing skills, branch, batch year, and community activity.",
          },
        ].map((f) => (
          <div key={f.title} className="card card-interactive" style={{ marginBottom: 0 }}>
            <span className="badge badge-indigo" style={{ marginBottom: 10 }}>{f.badge}</span>
            <h3 style={{ margin: "0 0 6px", fontSize: 16, display: "flex", alignItems: "center", gap: 6 }}>
              {f.title} <IconCheckVerified size={14} />
            </h3>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.55 }}>{f.desc}</p>
          </div>
        ))}
      </section>

      <footer style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 13, paddingTop: 24, borderTop: "1px solid var(--border-color)" }}>
        © {new Date().getFullYear()} ConnectAlumni — Chaibasa Engineering College Alumni Network
      </footer>
    </div>
  );
};

export default LandingPage;
