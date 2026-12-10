// src/pages/ConnectionsPage.js
import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import { Avatar, IconMessage } from "../components/Icons";
import { getProfileMatchSummary } from "../utils/connectAi";

const ConnectionsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [connections, setConnections] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("connections");

  const loadConnections = useCallback(async () => {
    try {
      const [connRes, pendRes] = await Promise.all([
        axios.get("/api/connections?status=accepted"),
        axios.get("/api/connections/pending-requests"),
      ]);
      setConnections(connRes.data.connections || []);
      setPending(pendRes.data.pending || []);
    } catch (err) {
      toast.error("Failed to load connections");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConnections();
  }, [loadConnections]);

  const handleRemoveConnection = async (connectionId) => {
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Guest accounts cannot modify connections.");
      return;
    }
    if (window.confirm("Remove this connection?")) {
      try {
        await axios.delete(`/api/connections/${connectionId}`);
        toast.success("Connection removed");
        loadConnections();
      } catch (err) {
        toast.error("Failed to remove");
      }
    }
  };

  const handleAccept = async (connectionId) => {
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Guest accounts cannot modify connections.");
      return;
    }
    try {
      await axios.post(`/api/connections/${connectionId}/accept`);
      toast.success("Accepted!");
      loadConnections();
    } catch (err) {
      toast.error("Failed to accept");
    }
  };

  const handleReject = async (connectionId) => {
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Guest accounts cannot modify connections.");
      return;
    }
    try {
      await axios.delete(`/api/connections/${connectionId}/reject`);
      toast.success("Rejected");
      loadConnections();
    } catch (err) {
      toast.error("Failed to reject");
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <div style={{ marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>My Network</h1>
        <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
          Manage your accepted connections and incoming requests
        </p>
      </div>

      <div className="pill-tabs" style={{ marginBottom: 16 }}>
        <button onClick={() => setTab("connections")} className={`pill-tab ${tab === "connections" ? "active" : ""}`}>
          Connections ({connections.length})
        </button>
        <button onClick={() => setTab("pending")} className={`pill-tab ${tab === "pending" ? "active" : ""}`}>
          Pending ({pending.length})
        </button>
      </div>

      {tab === "connections" && (
        <div>
          {connections.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: 36 }}>
              <p style={{ color: "var(--text-muted)", marginBottom: 12 }}>No connections yet.</p>
              <Link to="/alumni" className="btn-primary">Browse Alumni Directory</Link>
            </div>
          ) : (
            <div className="grid-2">
              {connections.map((conn) => {
                const matchTag = getProfileMatchSummary(conn, user);
                return (
                  <div key={conn.connection_id} className="card fade-in-up" style={{ marginBottom: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                      <Avatar firstName={conn.first_name} lastName={conn.last_name} size={42} seed={conn.connected_to} />
                      <div style={{ minWidth: 0 }}>
                        <h3 style={{ margin: 0, fontSize: 15.5 }}>{conn.first_name} {conn.last_name}</h3>
                        <p style={{ color: "var(--text-muted)", fontSize: 12.5, margin: "2px 0 0" }}>
                          {conn.headline || "Alumni"}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                      {conn.passout_year && <span className="badge badge-neutral">Batch {conn.passout_year}</span>}
                      {matchTag && <span className="badge badge-emerald">✨ {matchTag}</span>}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => navigate(`/messages?userId=${conn.connected_to}`)}
                        className="btn-primary"
                        style={{ flex: 1, fontSize: 12.5, padding: "7px 10px" }}
                      >
                        <IconMessage size={13} /> Message
                      </button>
                      <Link
                        to={`/alumni/${conn.connected_to}`}
                        className="btn-secondary"
                        style={{ flex: 1, fontSize: 12.5, padding: "7px 10px" }}
                      >
                        Profile
                      </Link>
                      <button
                        className="btn-cancel"
                        onClick={() => handleRemoveConnection(conn.connected_to)}
                        style={{ fontSize: 12.5, padding: "7px 10px" }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "pending" && (
        <div>
          {pending.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: 36 }}>
              <p style={{ color: "var(--text-muted)", margin: 0 }}>No pending requests</p>
            </div>
          ) : (
            <div className="grid-2">
              {pending.map((req) => {
                const matchTag = getProfileMatchSummary(req, user);
                return (
                  <div key={req.connection_id} className="card fade-in-up" style={{ marginBottom: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                      <Avatar firstName={req.first_name} lastName={req.last_name} size={42} seed={req.user_id} />
                      <div style={{ minWidth: 0 }}>
                        <h3 style={{ margin: 0, fontSize: 15.5 }}>{req.first_name} {req.last_name}</h3>
                        <p style={{ color: "var(--text-muted)", fontSize: 12.5, margin: "2px 0 0" }}>
                          {req.headline || "Alumni"}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                      {req.passout_year && <span className="badge badge-neutral">Batch {req.passout_year}</span>}
                      {matchTag && <span className="badge badge-emerald">✨ {matchTag}</span>}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn-primary" onClick={() => handleAccept(req.connection_id)} style={{ flex: 1 }}>
                        Accept
                      </button>
                      <button className="btn-secondary" onClick={() => handleReject(req.connection_id)} style={{ flex: 1 }}>
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ConnectionsPage;
