// src/pages/AlumniList.js
import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import { Avatar, IconSearch, IconSparkles, IconMapPin, IconMessage, IconX, IconSend } from "../components/Icons";
import { draftIcebreakerMessage, getProfileMatchSummary } from "../utils/connectAi";

const IcebreakerModal = ({ person, currentUser, onClose }) => {
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const [generating, setGenerating] = useState(true);

  useEffect(() => {
    let active = true;
    draftIcebreakerMessage(person, currentUser).then((msg) => {
      if (active) {
        setDraft(msg);
        setGenerating(false);
      }
    });
    return () => {
      active = false;
    };
  }, [person, currentUser]);

  const handleRegenerate = async () => {
    setGenerating(true);
    const msg = await draftIcebreakerMessage(person, currentUser);
    setDraft(msg);
    setGenerating(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, paddingBottom: 10, borderBottom: "1px solid var(--border-color)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <IconSparkles size={16} />
            <h3 style={{ margin: 0, fontSize: 16 }}>AI Icebreaker for {person.first_name}</h3>
          </div>
          <button onClick={onClose} className="btn-ghost"><IconX /></button>
        </div>

        <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "var(--text-muted)" }}>
          Personalized using {person.first_name}'s real profile ({person.passout_year ? `Batch ${person.passout_year}` : "Alumni"}
          {person.company ? ` • ${person.company}` : ""}). Review and edit before sending.
        </p>

        <textarea
          className="input-box"
          rows={4}
          value={generating ? "Drafting personalized message..." : draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={generating}
        />

        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <button type="button" onClick={handleRegenerate} disabled={generating} className="btn-ai">
            <IconSparkles size={13} /> Regenerate
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(draft);
                toast.success("Copied to clipboard!");
              }}
              disabled={generating || !draft}
              className="btn-secondary"
            >
              Copy
            </button>
            <button
              type="button"
              onClick={() => navigate(`/messages?userId=${person.id}&draft=${encodeURIComponent(draft)}`)}
              disabled={generating || !draft}
              className="btn-primary"
            >
              <IconSend size={13} /> Open in Messages
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AlumniList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [alumni, setAlumni] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [branchFilter, setBranchFilter] = useState("All");
  const [batchFilter, setBatchFilter] = useState("All");
  const [icebreakerTarget, setIcebreakerTarget] = useState(null);

  const loadAlumni = async (search = "") => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/users/directory?search=${encodeURIComponent(search)}`);
      setAlumni(res.data.users || []);
    } catch (err) {
      toast.error("Failed to load alumni");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delaySearch = setTimeout(() => {
      loadAlumni(searchTerm);
    }, 450);
    return () => clearTimeout(delaySearch);
  }, [searchTerm]);

  const branches = useMemo(
    () => ["All", ...Array.from(new Set(alumni.map((a) => a.branch).filter(Boolean))).sort()],
    [alumni]
  );
  const batches = useMemo(
    () => ["All", ...Array.from(new Set(alumni.map((a) => a.passout_year).filter(Boolean))).sort((a, b) => b - a)],
    [alumni]
  );

  const filtered = useMemo(() => {
    return alumni.filter((person) => {
      if (branchFilter !== "All" && person.branch !== branchFilter) return false;
      if (batchFilter !== "All" && String(person.passout_year) !== String(batchFilter)) return false;
      return true;
    });
  }, [alumni, branchFilter, batchFilter]);

  return (
    <div style={{ maxWidth: 780, margin: "0 auto" }}>
      {icebreakerTarget && (
        <IcebreakerModal
          person={icebreakerTarget}
          currentUser={user}
          onClose={() => setIcebreakerTarget(null)}
        />
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Alumni Directory</h1>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
            Search verified students & alumni by name, batch, branch, or networking goal
          </p>
        </div>
        <span className="badge badge-neutral">{filtered.length} profiles</span>
      </div>

      <div className="card" style={{ padding: 14, marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10 }}>
          <span style={{ color: "var(--text-muted)" }}><IconSearch /></span>
          <input
            type="text"
            className="input-box"
            placeholder="Search by name, email, branch, or batch (e.g., 2026)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ margin: 0, flex: 1, border: "none", boxShadow: "none", background: "transparent", padding: "4px 0" }}
          />
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select
            className="input-box"
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            style={{ width: "auto", margin: 0, padding: "6px 10px", fontSize: 12.5 }}
          >
            {batches.map((b) => (
              <option key={b} value={b}>{b === "All" ? "All Batches" : `Batch ${b}`}</option>
            ))}
          </select>
          <select
            className="input-box"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            style={{ width: "auto", margin: 0, padding: "6px 10px", fontSize: 12.5 }}
          >
            {branches.map((b) => (
              <option key={b} value={b}>{b === "All" ? "All Branches" : b}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <PageSkeleton />
      ) : (
        <div className="grid-2">
          {filtered.map((person) => {
            const matchSummary = getProfileMatchSummary(person, user);
            return (
              <div
                key={person.id}
                className="card card-interactive fade-in-up"
                style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", marginBottom: 0 }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 11, marginBottom: 10 }}>
                    <Avatar firstName={person.first_name} lastName={person.last_name} size={42} seed={person.id} />
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ margin: "0 0 2px", fontSize: 15.5 }}>
                        {person.first_name} {person.last_name}
                      </h3>
                      <p style={{ color: "var(--text-muted)", fontSize: 12.5, margin: 0, lineHeight: 1.4 }}>
                        {person.headline || "Alumni"}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
                    {person.passout_year && <span className="badge badge-neutral">Batch {person.passout_year}</span>}
                    {person.branch && <span className="badge badge-neutral">{person.branch}</span>}
                    {person.company && <span className="badge badge-indigo">{person.company}</span>}
                    {person.location && (
                      <span className="badge badge-neutral">
                        <IconMapPin size={11} /> {person.location}
                      </span>
                    )}
                  </div>

                  {matchSummary && (
                    <div style={{ fontSize: 11.5, color: "var(--emerald)", fontWeight: 600, marginBottom: 10 }}>
                      ✨ {matchSummary}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border-color)" }}>
                  <Link to={`/alumni/${person.id}`} className="btn-secondary" style={{ flex: 1, fontSize: 12.5, padding: "7px 10px" }}>
                    View Profile
                  </Link>
                  {String(person.id) !== String(user?.id) && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIcebreakerTarget(person)}
                        className="btn-ai"
                        style={{ fontSize: 12.5, padding: "7px 10px" }}
                      >
                        <IconSparkles size={13} /> Icebreaker
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/messages?userId=${person.id}`)}
                        className="btn-ghost"
                        style={{ padding: "7px 8px" }}
                        title="Message"
                      >
                        <IconMessage size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="card" style={{ gridColumn: "1 / -1", textAlign: "center", padding: "36px 20px" }}>
              <p style={{ color: "var(--text-muted)", margin: 0 }}>
                No alumni found matching "{searchTerm}".
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AlumniList;
