// src/pages/DashboardPage.js
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth, PageSkeleton } from "../App";
import { Avatar, IconBriefcase, IconUsers } from "../components/Icons";
import { getProfileMatchSummary } from "../utils/connectAi";

const DashboardPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ alumniCount: 0, activeJobs: 0 });
  const [recentJobs, setRecentJobs] = useState([]);
  const [batchmates, setBatchmates] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const [alumniRes, jobsRes, pendingRes] = await Promise.all([
          axios.get("/api/users/directory?limit=100"),
          axios.get("/api/jobs"),
          axios.get("/api/connections/pending-requests"),
        ]);

        const allAlumni = alumniRes.data.users || [];
        const allJobs = jobsRes.data.jobs || [];

        setStats({ alumniCount: allAlumni.length, activeJobs: allJobs.length });
        setRecentJobs(allJobs.slice(0, 3));
        setPendingCount(pendingRes.data.pending?.length || 0);

        if (user?.passout_year) {
          const batchRes = await axios.get(`/api/users/directory?passoutYear=${user.passout_year}`);
          const peers = (batchRes.data.users || []).filter((u) => u.id !== user.id).slice(0, 4);
          setBatchmates(peers);
        }
      } catch (err) {
        console.error("Dashboard load error", err);
      } finally {
        setLoading(false);
      }
    };
    if (user) loadDashboardData();
  }, [user]);

  if (loading) return <PageSkeleton />;

  return (
    <div style={{ maxWidth: 780, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Dashboard</h1>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
            Welcome back to your command center.
          </p>
        </div>
        <Link to="/profile/edit" className="btn-secondary">Edit Profile</Link>
      </div>

      {pendingCount > 0 && (
        <div
          className="card"
          style={{
            background: "var(--primary-soft)",
            borderColor: "var(--primary-border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ color: "var(--primary)", fontWeight: 600, fontSize: 13.5 }}>
            You have {pendingCount} new connection request{pendingCount > 1 ? "s" : ""} waiting!
          </div>
          <button onClick={() => navigate("/connections")} className="btn-primary">Review</button>
        </div>
      )}

      <div className="grid-3" style={{ marginBottom: 16 }}>
        <div className="card" style={{ marginBottom: 0, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>
            <span>NETWORK SIZE</span>
            <IconUsers size={15} />
          </div>
          <div className="font-display" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.alumniCount}</div>
        </div>
        <div className="card" style={{ marginBottom: 0, padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>
            <span>ACTIVE JOBS</span>
            <IconBriefcase size={15} />
          </div>
          <div className="font-display" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>{stats.activeJobs}</div>
        </div>
        <div className="card" style={{ marginBottom: 0, padding: 14, overflow: "hidden" }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>STATUS</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginTop: 8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {user?.headline || "Headline not set"}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15.5 }}>Batch of {user?.passout_year}</h3>
            <Link to="/alumni" style={{ fontSize: 12.5, fontWeight: 600 }}>View Directory →</Link>
          </div>
          {batchmates.length === 0 ? (
            <p style={{ margin: 0, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
              No other batchmates registered yet.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {batchmates.map((peer) => {
                const matchTag = getProfileMatchSummary(peer, user);
                return (
                  <div
                    key={peer.id}
                    className="surface-subtle"
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", gap: 10 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <Avatar firstName={peer.first_name} lastName={peer.last_name} size={36} seed={peer.id} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700 }}>{peer.first_name} {peer.last_name}</div>
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {matchTag || peer.headline || "Alumni"}
                        </div>
                      </div>
                    </div>
                    <button onClick={() => navigate(`/alumni/${peer.id}`)} className="btn-secondary" style={{ padding: "5px 10px", fontSize: 12 }}>
                      Profile
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15.5 }}>Recent Opportunities</h3>
            <Link to="/jobs" style={{ fontSize: 12.5, fontWeight: 600 }}>Job Board →</Link>
          </div>
          {recentJobs.length === 0 ? (
            <p style={{ margin: 0, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No jobs posted yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {recentJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => navigate("/jobs")}
                  className="surface-subtle"
                  style={{ padding: "10px 12px", cursor: "pointer" }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--primary)" }}>{job.title}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 500, marginTop: 2 }}>
                    {job.company} {job.location && <span style={{ color: "var(--text-muted)" }}>• {job.location}</span>}
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                    {job.job_type && <span className="badge badge-neutral">{job.job_type}</span>}
                    {job.experience_level && <span className="badge badge-neutral">{job.experience_level}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
