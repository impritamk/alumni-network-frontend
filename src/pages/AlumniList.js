// src/pages/AlumniList.js
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import {
  Avatar,
  IconSearch,
  IconSparkles,
  IconCheckVerified,
  IconMapPin,
  IconX,
  IconSend,
  IconMessage,
} from "../components/Icons";
import {
  getAlumniDirectory,
  getConnectionStatusForUser,
  sendConnectionRequest,
  removeOrCancelConnection,
  acceptIncomingRequest,
  openOrCreateThread,
  sendThreadMessage,
} from "../services/dataService";
import { generateIcebreaker } from "../services/aiEngine";

const AlumniPreviewDrawer = ({ person, currentUser, onClose, onStatusChanged }) => {
  const navigate = useNavigate();
  const [icebreaker, setIcebreaker] = useState("");
  const [drafting, setDrafting] = useState(false);
  const status = getConnectionStatusForUser(person.id);

  const handleDraftIcebreaker = async () => {
    setDrafting(true);
    const msg = await generateIcebreaker(person, currentUser);
    setIcebreaker(msg);
    setDrafting(false);
    toast.success("AI Icebreaker drafted!");
  };

  const handleSendIcebreaker = () => {
    if (!icebreaker.trim()) return;
    openOrCreateThread(person.id);
    sendThreadMessage(person.id, icebreaker.trim(), currentUser?.id);
    toast.success(`Icebreaker sent to ${person.first_name}!`);
    navigate(`/messages?userId=${person.id}`);
  };

  const handleConnectAction = () => {
    if (status === "not_connected") {
      sendConnectionRequest(person.id);
      toast.success(`Connection request sent to ${person.first_name}`);
    } else if (status === "incoming") {
      acceptIncomingRequest(person.id);
      toast.success(`Connected with ${person.first_name}!`);
    } else {
      removeOrCancelConnection(person.id);
      toast.success(status === "pending" ? "Request cancelled" : "Disconnected");
    }
    onStatusChanged();
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel fade-in-up" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <span className="badge badge-indigo">Alumni Profile Preview</span>
          <button onClick={onClose} className="btn-ghost"><IconX /></button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
          <Avatar firstName={person.first_name} lastName={person.last_name} size={58} seed={person.id} />
          <div>
            <h2 style={{ margin: 0, fontSize: 19, display: "flex", alignItems: "center", gap: 6 }}>
              {person.first_name} {person.last_name}
              <IconCheckVerified size={16} />
            </h2>
            <p style={{ margin: "3px 0 0", fontSize: 13.5, color: "var(--text-muted)" }}>
              {person.headline}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
          <span className="badge badge-neutral">Batch {person.passout_year}</span>
          {person.branch && <span className="badge badge-neutral">{person.branch}</span>}
          {person.company && <span className="badge badge-indigo">{person.company}</span>}
          {person.location && (
            <span className="badge badge-neutral">
              <IconMapPin size={11} /> {person.location}
            </span>
          )}
        </div>

        {person.open_to && (
          <div className="surface-subtle" style={{ padding: "10px 12px", marginBottom: 16, fontSize: 13 }}>
            <strong>Open to:</strong> <span style={{ color: "var(--emerald)" }}>{person.open_to}</span>
          </div>
        )}

        {person.bio && (
          <p style={{ fontSize: 13.5, lineHeight: 1.55, color: "var(--text-secondary)", marginBottom: 16 }}>
            {person.bio}
          </p>
        )}

        {person.skills && person.skills.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>TOP SKILLS</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {person.skills.map((s) => (
                <span key={s} className="badge badge-neutral">{s}</span>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          <button
            onClick={handleConnectAction}
            className={status === "not_connected" || status === "incoming" ? "btn-primary" : "btn-cancel"}
            style={{ flex: 1 }}
          >
            {status === "accepted"
              ? "✓ Connected"
              : status === "pending"
              ? "Pending (Cancel)"
              : status === "incoming"
              ? "Accept Request"
              : "Connect"}
          </button>
          <button
            onClick={() => navigate(`/messages?userId=${person.id}`)}
            className="btn-secondary"
            style={{ flex: 1 }}
          >
            <IconMessage size={15} /> Message
          </button>
          <button
            onClick={() => navigate(`/alumni/${person.id}`)}
            className="btn-secondary"
          >
            Full Page
          </button>
        </div>

        {/* AI Icebreaker Box */}
        <div className="surface-subtle" style={{ padding: 14, borderColor: "var(--primary-border)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <IconSparkles size={14} /> AI Icebreaker Co-Pilot
            </span>
            <button onClick={handleDraftIcebreaker} disabled={drafting} className="btn-ai" style={{ padding: "4px 10px", fontSize: 11.5 }}>
              {drafting ? "Drafting..." : icebreaker ? "Regenerate" : "Generate DM"}
            </button>
          </div>
          <p style={{ margin: "0 0 8px", fontSize: 12, color: "var(--text-muted)" }}>
            Crafts a personalized cold DM referencing {person.first_name}'s role at {person.company || "their team"} & shared CEC roots.
          </p>
          {icebreaker && (
            <>
              <textarea
                className="input-box"
                rows={4}
                value={icebreaker}
                onChange={(e) => setIcebreaker(e.target.value)}
                style={{ fontSize: 13, marginBottom: 8 }}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(icebreaker);
                    toast.success("Copied to clipboard!");
                  }}
                  className="btn-secondary"
                  style={{ flex: 1, fontSize: 12 }}
                >
                  Copy Text
                </button>
                <button onClick={handleSendIcebreaker} className="btn-primary" style={{ flex: 1, fontSize: 12 }}>
                  <IconSend size={13} /> Send to Inbox
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const AlumniList = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [alumni, setAlumni] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [batchFilter, setBatchFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [companyFilter, setCompanyFilter] = useState(() => searchParams.get("company") || "All");
  const [mentorOnly, setMentorOnly] = useState(false);
  const [selectedAlumnus, setSelectedAlumnus] = useState(null);
  const [, setTick] = useState(0);

  const loadAlumni = useCallback(async () => {
    const list = await getAlumniDirectory();
    setAlumni(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAlumni();
    const handler = () => setTick((t) => t + 1);
    window.addEventListener("ca:data-updated", handler);
    return () => window.removeEventListener("ca:data-updated", handler);
  }, [loadAlumni]);

  useEffect(() => {
    const c = searchParams.get("company");
    if (c) setCompanyFilter(c);
  }, [searchParams]);

  const batches = useMemo(
    () => ["All", ...Array.from(new Set(alumni.map((a) => a.passout_year).filter(Boolean))).sort((a, b) => b - a)],
    [alumni]
  );
  const branches = useMemo(
    () => ["All", ...Array.from(new Set(alumni.map((a) => a.branch).filter(Boolean))).sort()],
    [alumni]
  );
  const cities = useMemo(
    () => ["All", ...Array.from(new Set(alumni.map((a) => (a.location || "").split(",")[0].trim()).filter(Boolean))).sort()],
    [alumni]
  );
  const companies = useMemo(
    () => ["All", ...Array.from(new Set(alumni.map((a) => a.company).filter(Boolean))).sort()],
    [alumni]
  );

  const filtered = useMemo(() => {
    return alumni.filter((person) => {
      if (String(person.id) === String(user?.id)) return false;
      if (batchFilter !== "All" && String(person.passout_year) !== String(batchFilter)) return false;
      if (branchFilter !== "All" && person.branch !== branchFilter) return false;
      if (companyFilter !== "All" && (person.company || "").toLowerCase() !== companyFilter.toLowerCase()) return false;
      if (cityFilter !== "All" && !(person.location || "").toLowerCase().includes(cityFilter.toLowerCase())) return false;
      if (mentorOnly && !(person.open_to || "").toLowerCase().includes("mentor") && !(person.open_to || "").toLowerCase().includes("referral")) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hay = `${person.first_name} ${person.last_name} ${person.headline || ""} ${person.company || ""} ${person.branch || ""} ${(person.skills || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [alumni, user, batchFilter, branchFilter, companyFilter, cityFilter, mentorOnly, searchTerm]);

  const handleQuickConnect = (e, person) => {
    e.stopPropagation();
    const status = getConnectionStatusForUser(person.id);
    if (status === "not_connected") {
      sendConnectionRequest(person.id);
      toast.success(`Request sent to ${person.first_name}`);
    } else if (status === "incoming") {
      acceptIncomingRequest(person.id);
      toast.success(`Connected with ${person.first_name}!`);
    } else {
      removeOrCancelConnection(person.id);
      toast.success(status === "pending" ? "Request cancelled" : "Disconnected");
    }
    setTick((t) => t + 1);
  };

  if (loading) return <PageSkeleton />;

  return (
    <div style={{ maxWidth: 780, margin: "0 auto" }}>
      {selectedAlumnus && (
        <AlumniPreviewDrawer
          person={selectedAlumnus}
          currentUser={user}
          onClose={() => setSelectedAlumnus(null)}
          onStatusChanged={() => setTick((t) => t + 1)}
        />
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Alumni Directory</h1>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
            Discover verified Chaibasa Engineering College alumni across global tech & core teams
          </p>
        </div>
        <span className="badge badge-neutral">{filtered.length} alumni shown</span>
      </div>

      {/* Multi-Filter Bar */}
      <div className="card" style={{ padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <span style={{ color: "var(--text-muted)" }}><IconSearch /></span>
          <input
            type="text"
            className="input-box"
            placeholder="Search by name, company, skill (Go, React, SQL), or headline..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ margin: 0, border: "none", background: "transparent", padding: "4px 0", boxShadow: "none" }}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: 8 }}>
          <select className="input-box" value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} style={{ margin: 0, padding: "7px 10px", fontSize: 12.5 }}>
            {batches.map((b) => <option key={b} value={b}>{b === "All" ? "All Batches" : `Batch ${b}`}</option>)}
          </select>
          <select className="input-box" value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} style={{ margin: 0, padding: "7px 10px", fontSize: 12.5 }}>
            {branches.map((b) => <option key={b} value={b}>{b === "All" ? "All Branches" : b}</option>)}
          </select>
          <select className="input-box" value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)} style={{ margin: 0, padding: "7px 10px", fontSize: 12.5 }}>
            {companies.map((c) => <option key={c} value={c}>{c === "All" ? "All Companies" : c}</option>)}
          </select>
          <select className="input-box" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} style={{ margin: 0, padding: "7px 10px", fontSize: 12.5 }}>
            {cities.map((c) => <option key={c} value={c}>{c === "All" ? "All Cities" : c}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setMentorOnly((m) => !m)}
            className={`pill-tab ${mentorOnly ? "active" : ""}`}
            style={{ justifyContent: "center", borderRadius: 10 }}
          >
            Open to Mentor
          </button>
        </div>
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "36px 20px" }}>
          <p style={{ color: "var(--text-muted)", margin: "0 0 12px" }}>No alumni match these filters.</p>
          <button
            onClick={() => {
              setSearchTerm("");
              setBatchFilter("All");
              setBranchFilter("All");
              setCompanyFilter("All");
              setCityFilter("All");
              setMentorOnly(false);
            }}
            className="btn-secondary"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {filtered.map((person) => {
            const status = getConnectionStatusForUser(person.id);
            return (
              <div
                key={person.id}
                onClick={() => setSelectedAlumnus(person)}
                className="card card-interactive fade-in-up"
                style={{ cursor: "pointer", display: "flex", flexDirection: "column", justifyContent: "space-between", marginBottom: 0 }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
                    <Avatar firstName={person.first_name} lastName={person.last_name} size={44} seed={person.id} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <h3 style={{ margin: 0, fontSize: 15.5 }}>{person.first_name} {person.last_name}</h3>
                        <IconCheckVerified size={14} />
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 2, lineHeight: 1.35 }}>
                        {person.headline || "Verified CEC Alumnus"}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 12 }}>
                    <span className="badge badge-neutral">'{String(person.passout_year || 2022).slice(-2)} {person.branch || "CEC"}</span>
                    {person.company && <span className="badge badge-indigo">{person.company}</span>}
                    {person.location && <span className="badge badge-neutral">{person.location.split(",")[0]}</span>}
                    {(person.open_to || "").toLowerCase().includes("mentor") && (
                      <span className="badge badge-emerald">Mentor</span>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border-color)" }} onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={(e) => handleQuickConnect(e, person)}
                    className={status === "not_connected" || status === "incoming" ? "btn-primary" : "btn-cancel"}
                    style={{ flex: 1, fontSize: 12.5, padding: "7px 10px" }}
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
                    onClick={() => setSelectedAlumnus(person)}
                    className="btn-ai"
                    style={{ fontSize: 12.5, padding: "7px 10px" }}
                  >
                    <IconSparkles size={13} /> Icebreaker
                  </button>
                  <button
                    onClick={() => navigate(`/alumni/${person.id}`)}
                    className="btn-secondary"
                    style={{ fontSize: 12.5, padding: "7px 10px" }}
                  >
                    Profile
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AlumniList;
