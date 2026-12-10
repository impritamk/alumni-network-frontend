// src/pages/ConnectionsPage.js
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import { Avatar, IconSparkles, IconCheckVerified, IconMessage } from "../components/Icons";
import { rankMentorMatches, generateIcebreaker } from "../services/aiEngine";
import {
  getAlumniDirectory,
  getConnectionsState,
  sendConnectionRequest,
  acceptIncomingRequest,
  rejectIncomingRequest,
  removeOrCancelConnection,
  getConnectionStatusForUser,
  openOrCreateThread,
  sendThreadMessage,
} from "../services/dataService";

const ConnectionsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [alumni, setAlumni] = useState([]);
  const [connState, setConnState] = useState({ accepted: [], incomingPending: [], outgoingPending: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("matches");
  const [icebreakers, setIcebreakers] = useState({});
  const [draftingId, setDraftingId] = useState(null);

  const loadData = useCallback(async () => {
    const list = await getAlumniDirectory();
    setAlumni(list);
    setConnState(getConnectionsState());
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const handler = () => setConnState(getConnectionsState());
    window.addEventListener("ca:data-updated", handler);
    return () => window.removeEventListener("ca:data-updated", handler);
  }, [loadData]);

  const byId = useMemo(() => {
    const map = {};
    alumni.forEach((a) => {
      map[String(a.id)] = a;
    });
    return map;
  }, [alumni]);

  const acceptedPeople = connState.accepted.map((id) => byId[String(id)]).filter(Boolean);
  const incomingPeople = connState.incomingPending.map((id) => byId[String(id)]).filter(Boolean);
  const outgoingPeople = connState.outgoingPending.map((id) => byId[String(id)]).filter(Boolean);
  const mentorMatches = useMemo(() => rankMentorMatches(alumni, user), [alumni, user]);

  const handleDraftIcebreaker = async (person) => {
    setDraftingId(person.id);
    const text = await generateIcebreaker(person, user);
    setIcebreakers((prev) => ({ ...prev, [person.id]: text }));
    setDraftingId(null);
    toast.success(`Drafted icebreaker for ${person.first_name}!`);
  };

  const handleSendIcebreaker = (person) => {
    const msg = icebreakers[person.id];
    if (!msg?.trim()) return;
    openOrCreateThread(person.id);
    sendThreadMessage(person.id, msg.trim(), user?.id);
    toast.success(`Message sent to ${person.first_name}!`);
    navigate(`/messages?userId=${person.id}`);
  };

  if (loading) return <PageSkeleton />;

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <div style={{ marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>My Network & AI Mentors</h1>
        <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
          Personalized AI mentor recommendations, active connections & pending requests
        </p>
      </div>

      {/* Tabs */}
      <div className="pill-tabs" style={{ marginBottom: 16 }}>
        <button onClick={() => setTab("matches")} className={`pill-tab ${tab === "matches" ? "active" : ""}`}>
          <IconSparkles size={13} /> AI Mentor Matches ({mentorMatches.length})
        </button>
        <button onClick={() => setTab("connections")} className={`pill-tab ${tab === "connections" ? "active" : ""}`}>
          Connected ({acceptedPeople.length})
        </button>
        <button onClick={() => setTab("pending")} className={`pill-tab ${tab === "pending" ? "active" : ""}`}>
          Requests ({incomingPeople.length})
        </button>
        <button onClick={() => setTab("sent")} className={`pill-tab ${tab === "sent" ? "active" : ""}`}>
          Sent ({outgoingPeople.length})
        </button>
      </div>

      {/* AI Mentor Matches */}
      {tab === "matches" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mentorMatches.map((person) => {
            const status = getConnectionStatusForUser(person.id);
            const draft = icebreakers[person.id];
            return (
              <div key={person.id} className="card card-interactive fade-in-up" style={{ marginBottom: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <Avatar firstName={person.first_name} lastName={person.last_name} size={46} seed={person.id} />
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <Link to={`/alumni/${person.id}`} style={{ fontWeight: 700, fontSize: 15.5, color: "var(--text-main)" }}>
                          {person.first_name} {person.last_name}
                        </Link>
                        <IconCheckVerified size={14} />
                        <span className="badge badge-indigo">{person.matchScore}% Match</span>
                      </div>
                      <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>{person.headline}</div>
                      <div style={{ fontSize: 12, color: "var(--emerald)", fontWeight: 600, marginTop: 5 }}>
                        Why matched: {person.matchReason}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      onClick={() => {
                        if (status === "not_connected") {
                          sendConnectionRequest(person.id);
                          toast.success(`Request sent to ${person.first_name}`);
                        } else if (status === "incoming") {
                          acceptIncomingRequest(person.id);
                          toast.success(`Connected with ${person.first_name}!`);
                        } else {
                          removeOrCancelConnection(person.id);
                          toast.success("Updated connection");
                        }
                      }}
                      className={status === "not_connected" || status === "incoming" ? "btn-primary" : "btn-cancel"}
                    >
                      {status === "accepted"
                        ? "✓ Connected"
                        : status === "pending"
                        ? "Pending"
                        : status === "incoming"
                        ? "Accept"
                        : "Connect"}
                    </button>
                    <button
                      onClick={() => handleDraftIcebreaker(person)}
                      disabled={draftingId === person.id}
                      className="btn-ai"
                    >
                      <IconSparkles size={13} /> {draftingId === person.id ? "Drafting..." : "AI Icebreaker"}
                    </button>
                    <button onClick={() => navigate(`/messages?userId=${person.id}`)} className="btn-secondary">
                      <IconMessage size={14} /> Message
                    </button>
                  </div>
                </div>

                {draft && (
                  <div className="surface-subtle fade-in-up" style={{ marginTop: 12, padding: 12, borderColor: "var(--primary-border)" }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--primary)", marginBottom: 6 }}>
                      AI-Drafted Outreach Message
                    </div>
                    <textarea
                      className="input-box"
                      rows={3}
                      value={draft}
                      onChange={(e) => setIcebreakers((prev) => ({ ...prev, [person.id]: e.target.value }))}
                      style={{ marginBottom: 8, fontSize: 13 }}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                      <button
                        onClick={() => {
                          const copy = { ...icebreakers };
                          delete copy[person.id];
                          setIcebreakers(copy);
                        }}
                        className="btn-ghost"
                      >
                        Dismiss
                      </button>
                      <button onClick={() => handleSendIcebreaker(person)} className="btn-primary">
                        Send to Inbox
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Accepted Connections */}
      {tab === "connections" && (
        <div>
          {acceptedPeople.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: 36 }}>
              <p style={{ color: "var(--text-muted)", marginBottom: 12 }}>No active connections yet.</p>
              <button onClick={() => setTab("matches")} className="btn-primary">Explore AI Mentor Matches</button>
            </div>
          ) : (
            <div className="grid-2">
              {acceptedPeople.map((conn) => (
                <div key={conn.id} className="card fade-in-up" style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                    <Avatar firstName={conn.first_name} lastName={conn.last_name} size={44} seed={conn.id} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, display: "flex", alignItems: "center", gap: 5 }}>
                        {conn.first_name} {conn.last_name} <IconCheckVerified size={13} />
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{conn.headline}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => navigate(`/messages?userId=${conn.id}`)} className="btn-primary" style={{ flex: 1 }}>
                      Message
                    </button>
                    <Link to={`/alumni/${conn.id}`} className="btn-secondary" style={{ flex: 1 }}>
                      Profile
                    </Link>
                    <button
                      onClick={() => {
                        removeOrCancelConnection(conn.id);
                        toast.success("Connection removed");
                      }}
                      className="btn-cancel"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pending Incoming Requests */}
      {tab === "pending" && (
        <div>
          {incomingPeople.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: 36 }}>
              <p style={{ color: "var(--text-muted)", margin: 0 }}>You're all caught up — no pending requests.</p>
            </div>
          ) : (
            <div className="grid-2">
              {incomingPeople.map((req) => (
                <div key={req.id} className="card fade-in-up" style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                    <Avatar firstName={req.first_name} lastName={req.last_name} size={44} seed={req.id} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{req.first_name} {req.last_name}</div>
                      <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{req.headline}</div>
                      <span className="badge badge-neutral" style={{ marginTop: 4 }}>Batch {req.passout_year}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => {
                        acceptIncomingRequest(req.id);
                        toast.success(`You are now connected with ${req.first_name}!`);
                      }}
                      className="btn-primary"
                      style={{ flex: 1 }}
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => {
                        rejectIncomingRequest(req.id);
                        toast.success("Request declined");
                      }}
                      className="btn-secondary"
                      style={{ flex: 1 }}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sent Requests */}
      {tab === "sent" && (
        <div>
          {outgoingPeople.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: 36 }}>
              <p style={{ color: "var(--text-muted)", margin: 0 }}>No pending outgoing requests.</p>
            </div>
          ) : (
            <div className="grid-2">
              {outgoingPeople.map((p) => (
                <div key={p.id} className="card fade-in-up" style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                    <Avatar firstName={p.first_name} lastName={p.last_name} size={42} seed={p.id} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{p.first_name} {p.last_name}</div>
                      <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{p.headline}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link to={`/alumni/${p.id}`} className="btn-secondary" style={{ flex: 1 }}>View Profile</Link>
                    <button
                      onClick={() => {
                        removeOrCancelConnection(p.id);
                        toast.success("Request cancelled");
                      }}
                      className="btn-cancel"
                      style={{ flex: 1 }}
                    >
                      Cancel Request
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ConnectionsPage;
