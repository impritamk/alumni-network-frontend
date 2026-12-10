// src/pages/DashboardPage.js
import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, PageSkeleton } from "../App";
import { Avatar, IconBriefcase, IconUsers, IconCalendar, IconSparkles, IconCheckVerified } from "../components/Icons";
import {
  getAlumniDirectory,
  getJobs,
  getConnectionsState,
  getEvents,
  getApplications,
} from "../services/dataService";
import { rankMentorMatches } from "../services/aiEngine";

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ alumniCount: 0, activeJobs: 0, pendingCount: 0, rsvpCount: 0, appliedCount: 0 });
  const [recentJobs, setRecentJobs] = useState([]);
  const [topMentors, setTopMentors] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);

  const loadDashboard = useCallback(async () => {
    const [alumni, jobs] = await Promise.all([getAlumniDirectory(), getJobs()]);
    const conn = getConnectionsState();
    const events = getEvents();
    const apps = getApplications();

    setStats({
      alumniCount: alumni.length,
      activeJobs: jobs.length,
      pendingCount: conn.incomingPending.length,
      rsvpCount: events.filter((e) => e.rsvpStatus === "going").length,
      appliedCount: Object.keys(apps).length,
    });
    setRecentJobs(jobs.slice(0, 3));
    setTopMentors(rankMentorMatches(alumni, user).slice(0, 3));
    setUpcomingEvents(events.slice(0, 2));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadDashboard();
    window.addEventListener("ca:data-updated", loadDashboard);
    return () => window.removeEventListener("ca:data-updated", loadDashboard);
  }, [loadDashboard]);

  if (loading) return <PageSkeleton />;

  return (
    <div style={{ maxWidth: 780, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Command Dashboard</h1>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
            Welcome back, {user?.first_name} — here is your network & career snapshot
          </p>
        </div>
        <Link to="/profile/edit" className="btn-secondary">Edit Portfolio Card</Link>
      </div>

      {stats.pendingCount > 0 && (
        <div
          className="card"
          style={{
            borderColor: "var(--primary-border)",
            background: "var(--primary-soft)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--primary)" }}>
            You have {stats.pendingCount} pending connection request{stats.pendingCount > 1 ? "s" : ""} waiting for review.
          </div>
          <button onClick={() => navigate("/connections")} className="btn-primary">Review Requests</button>
        </div>
      )}

      {/* KPI Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 16 }}>
        <div className="card" style={{ marginBottom: 0, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: 12, fontWeight: 600 }}>
            <span>ALUMNI</span>
            <IconUsers size={15} />
          </div>
          <div className="font-display" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.alumniCount}</div>
        </div>
        <div className="card" style={{ marginBottom: 0, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: 12, fontWeight: 600 }}>
            <span>OPEN ROLES</span>
            <IconBriefcase size={15} />
          </div>
          <div className="font-display" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.activeJobs}</div>
        </div>
        <div className="card" style={{ marginBottom: 0, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: 12, fontWeight: 600 }}>
            <span>APPLICATIONS</span>
            <IconSparkles size={15} />
          </div>
          <div className="font-display" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.appliedCount}</div>
        </div>
        <div className="card" style={{ marginBottom: 0, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-muted)", fontSize: 12, fontWeight: 600 }}>
            <span>EVENT RSVPS</span>
            <IconCalendar size={15} />
          </div>
          <div className="font-display" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.rsvpCount}</div>
        </div>
      </div>

      <div className="grid-2">
        {/* AI Top Mentor Matches */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15.5, display: "flex", alignItems: "center", gap: 6 }}>
              <IconSparkles size={15} /> Top AI Mentor Matches
            </h3>
            <Link to="/connections" style={{ fontSize: 12.5, fontWeight: 600 }}>See All →</Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {topMentors.map((m) => (
              <div
                key={m.id}
                onClick={() => navigate(`/alumni/${m.id}`)}
                className="surface-subtle"
                style={{ padding: "10px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, cursor: "pointer" }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <Avatar firstName={m.first_name} lastName={m.last_name} size={36} seed={m.id} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                      {m.first_name} {m.last_name} <IconCheckVerified size={12} />
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {m.headline}
                    </div>
                  </div>
                </div>
                <span className="badge badge-indigo">{m.matchScore}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Referral Roles */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15.5 }}>Latest Opportunities</h3>
            <Link to="/jobs" style={{ fontSize: 12.5, fontWeight: 600 }}>Job Board →</Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recentJobs.map((job) => (
              <div
                key={job.id}
                onClick={() => navigate("/jobs")}
                className="surface-subtle"
                style={{ padding: "10px 12px", cursor: "pointer" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <strong style={{ fontSize: 13.5 }}>{job.title}</strong>
                  {job.is_referral && <span className="badge badge-emerald">Referral</span>}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                  {job.company} • {job.location}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming Events Snapshot */}
      <div className="card" style={{ marginTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15.5 }}>Upcoming Events & Reunions</h3>
          <Link to="/events" style={{ fontSize: 12.5, fontWeight: 600 }}>Explore Events →</Link>
        </div>
        <div className="grid-2">
          {upcomingEvents.map((ev) => (
            <div key={ev.id} className="surface-subtle" style={{ padding: 12, cursor: "pointer" }} onClick={() => navigate("/events")}>
              <span className="badge badge-indigo" style={{ marginBottom: 6 }}>{ev.category}</span>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{ev.title}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{ev.date}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
