// src/pages/LandingPage.js
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { IconSun, IconMoon, IconSparkles } from "../components/Icons";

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
          <Link to="/login" className="btn-secondary">Login</Link>
          <Link to="/register" className="btn-primary">Register</Link>
        </div>
      </header>

      <section style={{ textAlign: "center", maxWidth: 760, margin: "0 auto 56px" }}>
        <span className="badge badge-indigo" style={{ padding: "6px 12px", marginBottom: 18 }}>
          Exclusive to Chaibasa Engineering College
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
          Your Campus. <span style={{ color: "var(--primary)" }}>Your Network.</span> Your Future.
        </h1>

        <p style={{ fontSize: 17, color: "var(--text-muted)", lineHeight: 1.6, margin: "0 auto 28px", maxWidth: 640 }}>
          Bridge the gap between graduation and your career. ConnectAlumni is the dedicated networking space for CEC students and alumni to share opportunities, seek mentorship, and grow together.
        </p>

        <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
          <Link to="/register" className="btn-primary" style={{ padding: "12px 24px", fontSize: 15 }}>
            Join the Network →
          </Link>
          <button onClick={onExploreAsGuest} className="btn-secondary" style={{ padding: "12px 24px", fontSize: 15 }}>
            Explore as Guest
          </button>
        </div>
      </section>

      <section className="grid-3" style={{ marginBottom: 48 }}>
        {[
          { badge: "Directory", title: "Smart Alumni Directory", desc: "Search for alumni by name, passout year, branch, or networking goal." },
          { badge: "Messaging", title: "Real-Time Messaging", desc: "Chat directly with peers and mentors over WebSockets with AI Icebreaker drafts." },
          { badge: "Careers", title: "Exclusive Job Board", desc: "Browse internships and full-time roles shared directly by alumni, with AI job parsing." },
          { badge: "Community", title: "Minimalist Feed", desc: "Share achievements, ask career questions, and polish posts with ConnectAI." },
          { badge: "Mentorship", title: "Goal-Oriented Networking", desc: "Profile tags and match summaries highlight shared branches and mentoring goals." },
          { badge: "Security", title: "Verified & Secure", desc: "JWT authentication and OTP verification keep the campus community trusted." },
        ].map((f) => (
          <div key={f.title} className="card" style={{ marginBottom: 0 }}>
            <span className="badge badge-indigo" style={{ marginBottom: 10 }}>
              <IconSparkles size={11} /> {f.badge}
            </span>
            <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>{f.title}</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.55 }}>{f.desc}</p>
          </div>
        ))}
      </section>

      <footer style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 13, paddingTop: 24, borderTop: "1px solid var(--border-color)" }}>
        © {new Date().getFullYear()} ConnectAlumni. Built for Chaibasa Engineering College.
      </footer>
    </div>
  );
};

export default LandingPage;
