// src/pages/JobsPage.js
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import {
  IconBriefcase,
  IconSparkles,
  IconPlus,
  IconSearch,
  IconExternal,
  IconMapPin,
  IconTrash,
  IconX,
  IconRefresh,
} from "../components/Icons";
import {
  getJobs,
  saveJob,
  deleteJobById,
  refreshJobsWithAI,
  getApplications,
  submitJobApplication,
  updateApplicationStatus,
} from "../services/dataService";
import { polishPostWithAI } from "../services/aiEngine";

const JobFormModal = ({ job, onClose, onSuccess }) => {
  const { user } = useAuth();
  const isEdit = !!job;
  const [form, setForm] = useState(
    job
      ? {
          ...job,
          jobType: job.job_type || "Full-time",
          experienceLevel: job.experience_level || "Entry-level",
          salaryRange: job.salary_range || "",
          applyLink: job.apply_link || "",
          batchEligibility: job.batch_eligibility || "2024, 2025, 2026",
          techStack: Array.isArray(job.tech_stack) ? job.tech_stack.join(", ") : "",
          isReferral: Boolean(job.is_referral),
        }
      : {
          title: "",
          company: "",
          location: "Bengaluru / Remote",
          jobType: "Full-time",
          experienceLevel: "Entry-level",
          salaryRange: "",
          applyLink: "",
          batchEligibility: "2024, 2025, 2026",
          techStack: "React, Node.js, TypeScript",
          isReferral: true,
          description: "",
          requirements: "",
        }
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await saveJob(form, user, job?.id || null);
      toast.success(isEdit ? "Opportunity updated!" : "Opportunity published!");
      onSuccess();
    } catch {
      toast.error("Failed to save job");
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid var(--border-color)" }}>
          <h3 style={{ margin: 0 }}>{isEdit ? "Edit Opportunity" : "Post Job or Alumni Referral"}</h3>
          <button onClick={onClose} className="btn-ghost"><IconX /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Role Title *</label>
              <input className="input-box" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="e.g. SDE-1 Backend" />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Company *</label>
              <input className="input-box" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required placeholder="e.g. Razorpay" />
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Location</label>
              <input className="input-box" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Compensation / Stipend</label>
              <input className="input-box" value={form.salaryRange} onChange={(e) => setForm({ ...form, salaryRange: e.target.value })} placeholder="e.g. ₹14–18 LPA" />
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Type</label>
              <select className="input-box" value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })}>
                <option>Full-time</option>
                <option>Internship</option>
                <option>Contract</option>
                <option>Part-time</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Batch Eligibility</label>
              <input className="input-box" value={form.batchEligibility} onChange={(e) => setForm({ ...form, batchEligibility: e.target.value })} placeholder="2024, 2025, 2026" />
            </div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 600 }}>Tech Stack (comma separated)</label>
          <input className="input-box" value={form.techStack} onChange={(e) => setForm({ ...form, techStack: e.target.value })} placeholder="React, Go, PostgreSQL" />

          <label style={{ fontSize: 12, fontWeight: 600 }}>Careers / Apply Link</label>
          <input className="input-box" type="url" value={form.applyLink} onChange={(e) => setForm({ ...form, applyLink: e.target.value })} placeholder="https://careers.company.com/..." />

          <label style={{ fontSize: 12, fontWeight: 600 }}>Description *</label>
          <textarea className="input-box" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />

          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, marginBottom: 14, cursor: "pointer" }}>
            <input type="checkbox" checked={form.isReferral} onChange={(e) => setForm({ ...form, isReferral: e.target.checked })} style={{ accentColor: "var(--primary)" }} />
            I can refer CEC candidates directly for this role
          </label>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : isEdit ? "Save Changes" : "Publish Opportunity"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ReferralApplyModal = ({ job, user, onClose, onSubmitted }) => {
  const [mode, setMode] = useState(job.is_referral ? "referral" : "apply");
  const [resumeLink, setResumeLink] = useState(user?.github_url || "https://drive.google.com/file/resume-2026");
  const [pitch, setPitch] = useState(
    `Hi ${job.first_name || "there"}, I'm ${user?.first_name || "Rahul"} (Batch ${user?.passout_year || 2026}, ${user?.branch || "CSE"}) from CEC. I've built production projects with ${(job.tech_stack || ["React", "Node.js"]).slice(0, 2).join(" & ")} and would love to be considered for ${job.title} at ${job.company}.`
  );
  const [drafting, setDrafting] = useState(false);

  const handleAIDraft = async () => {
    setDrafting(true);
    const refined = await polishPostWithAI(
      `Referral request for ${job.title} at ${job.company}. Candidate: ${user?.first_name} ${user?.last_name}, Batch ${user?.passout_year}, skills: ${(user?.skills || []).join(", ")}. Pitch: ${pitch}`,
      "referral"
    );
    setPitch(refined);
    setDrafting(false);
    toast.success("AI referral pitch drafted!");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitJobApplication(job.id, { type: mode, resumeLink, pitch });
    toast.success(mode === "referral" ? `Referral request sent to ${job.first_name}!` : "Quick application recorded!");
    onSubmitted();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, paddingBottom: 10, borderBottom: "1px solid var(--border-color)" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16 }}>{mode === "referral" ? "Request Alumni Referral" : "Quick Apply"}</h3>
            <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--text-muted)" }}>
              {job.title} • {job.company}
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost"><IconX /></button>
        </div>

        <div className="pill-tabs" style={{ marginBottom: 14 }}>
          <button type="button" onClick={() => setMode("referral")} className={`pill-tab ${mode === "referral" ? "active" : ""}`}>
            Alumni Referral
          </button>
          <button type="button" onClick={() => setMode("apply")} className={`pill-tab ${mode === "apply" ? "active" : ""}`}>
            Direct Quick Apply
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Resume / Portfolio URL *</label>
          <input
            type="url"
            className="input-box"
            value={resumeLink}
            onChange={(e) => setResumeLink(e.target.value)}
            required
            placeholder="https://drive.google.com/..."
          />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Pitch Note to {job.first_name || "Hiring Team"}</label>
            <button type="button" onClick={handleAIDraft} disabled={drafting} className="btn-ai" style={{ padding: "4px 9px", fontSize: 11.5 }}>
              <IconSparkles size={12} /> {drafting ? "Drafting..." : "Auto-Draft Pitch"}
            </button>
          </div>
          <textarea
            className="input-box"
            rows={4}
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
            required
          />

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">
              {mode === "referral" ? "Send Referral Request" : "Submit Application"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const JobsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [applyTarget, setApplyTarget] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [syncingAI, setSyncingAI] = useState(false);

  const loadData = useCallback(async () => {
    const [j, apps] = await Promise.all([getJobs(), Promise.resolve(getApplications())]);
    setJobs(j);
    setApplications(apps);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener("ca:data-updated", handler);
    return () => window.removeEventListener("ca:data-updated", handler);
  }, [loadData]);

  const handleSyncAIJobs = () => {
    setSyncingAI(true);
    setTimeout(() => {
      refreshJobsWithAI();
      setSyncingAI(false);
      toast.success("ConnectAI fetched 2 fresh off-campus & referral drives!");
    }, 400);
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm("Remove this job listing?")) return;
    await deleteJobById(jobId);
    toast.success("Job removed");
  };

  const handleStatusChange = (jobId, nextStatus) => {
    updateApplicationStatus(jobId, nextStatus);
    toast.success(`Status updated to ${nextStatus}`);
  };

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (filter === "Referrals" && !job.is_referral) return false;
      if (filter === "Internships" && job.job_type !== "Internship") return false;
      if (filter === "Full-time" && job.job_type !== "Full-time") return false;
      if (filter === "Applied" && !applications[job.id]) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const stackStr = (job.tech_stack || []).join(" ").toLowerCase();
        return (
          (job.title || "").toLowerCase().includes(q) ||
          (job.company || "").toLowerCase().includes(q) ||
          (job.location || "").toLowerCase().includes(q) ||
          stackStr.includes(q)
        );
      }
      return true;
    });
  }, [jobs, filter, search, applications]);

  if (loading) return <PageSkeleton />;

  const appliedCount = Object.keys(applications).length;

  return (
    <div style={{ maxWidth: 740, margin: "0 auto" }}>
      {showCreateModal && (
        <JobFormModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            loadData();
          }}
        />
      )}
      {editingJob && (
        <JobFormModal
          job={editingJob}
          onClose={() => setEditingJob(null)}
          onSuccess={() => {
            setEditingJob(null);
            loadData();
          }}
        />
      )}
      {applyTarget && (
        <ReferralApplyModal
          job={applyTarget}
          user={user}
          onClose={() => setApplyTarget(null)}
          onSubmitted={() => {
            setApplyTarget(null);
            loadData();
          }}
        />
      )}

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Jobs & Alumni Referrals</h1>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
            Off-campus drives, internships & direct referral queues curated by CEC alumni
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleSyncAIJobs} disabled={syncingAI} className="btn-ai">
            <IconRefresh size={14} spinning={syncingAI} />
            {syncingAI ? "Syncing..." : "AI Refresh Jobs"}
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn-primary">
            <IconPlus size={15} /> Post Role
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="card" style={{ padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <span style={{ color: "var(--text-muted)" }}><IconSearch /></span>
          <input
            type="text"
            className="input-box"
            placeholder="Search role, company (Google, Razorpay), or tech stack (React, Go, SQL)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ margin: 0, border: "none", background: "transparent", padding: "4px 0", boxShadow: "none" }}
          />
        </div>
        <div className="pill-tabs">
          {[
            { id: "All", label: `All (${jobs.length})` },
            { id: "Referrals", label: "Alumni Referrals" },
            { id: "Internships", label: "Internships" },
            { id: "Full-time", label: "Full-time" },
            { id: "Applied", label: `My Tracker (${appliedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`pill-tab ${filter === tab.id ? "active" : ""}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Job Cards */}
      {filteredJobs.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "36px 20px" }}>
          <IconBriefcase size={24} />
          <p style={{ color: "var(--text-muted)", margin: "10px 0 14px" }}>No matching opportunities found.</p>
          <button onClick={handleSyncAIJobs} className="btn-ai">
            <IconSparkles size={14} /> Fetch Opportunities with ConnectAI
          </button>
        </div>
      ) : (
        filteredJobs.map((job) => {
          const app = applications[job.id];
          const isExpanded = expandedId === job.id;
          return (
            <div key={job.id} className="card card-interactive fade-in-up">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, fontSize: 16.5 }}>{job.title}</h3>
                    {job.is_referral && (
                      <span className="badge badge-emerald">Referral Open</span>
                    )}
                    {job.ai_sourced && (
                      <span className="badge badge-indigo"><IconSparkles size={11} /> ConnectAI</span>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 600 }}>
                    <span>{job.company}</span>
                    {job.location && (
                      <span style={{ color: "var(--text-muted)", fontWeight: 400, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        • <IconMapPin size={12} /> {job.location}
                      </span>
                    )}
                  </div>
                </div>

                {app && (
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(job.id, e.target.value)}
                    className="badge badge-indigo"
                    style={{ cursor: "pointer", padding: "4px 10px" }}
                  >
                    <option value="Referral Requested">Referral Requested</option>
                    <option value="Applied">Applied</option>
                    <option value="In Review">In Review</option>
                    <option value="Interviewing">Interviewing</option>
                  </select>
                )}
              </div>

              {/* Tags */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
                {job.job_type && <span className="badge badge-neutral">{job.job_type}</span>}
                {job.salary_range && <span className="badge badge-emerald">{job.salary_range}</span>}
                {job.batch_eligibility && <span className="badge badge-neutral">Batch: {job.batch_eligibility}</span>}
                {(job.tech_stack || []).map((tech) => (
                  <span key={tech} className="badge badge-indigo" style={{ fontWeight: 500 }}>
                    {tech}
                  </span>
                ))}
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border-color)", fontSize: 13.5, lineHeight: 1.55 }}>
                  <p style={{ margin: "0 0 10px" }}>{job.description}</p>
                  {job.requirements && (
                    <p style={{ margin: "0 0 10px", color: "var(--text-muted)" }}>
                      <strong style={{ color: "var(--text-main)" }}>Requirements: </strong>
                      {job.requirements}
                    </p>
                  )}
                  <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                    Posted by{" "}
                    <button
                      type="button"
                      onClick={() => navigate(`/alumni/${job.referrer_id || job.posted_by}`)}
                      className="btn-ghost"
                      style={{ padding: 0, color: "var(--primary)", fontWeight: 600 }}
                    >
                      {job.first_name} {job.last_name}
                    </button>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    onClick={() => setApplyTarget(job)}
                    className={app ? "btn-secondary" : "btn-primary"}
                  >
                    {app ? "Update Referral / Application" : job.is_referral ? "Request Referral" : "Quick Apply"}
                  </button>
                  {job.apply_link && (
                    <a
                      href={job.apply_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                    >
                      Portal <IconExternal size={13} />
                    </a>
                  )}
                  <button onClick={() => setExpandedId(isExpanded ? null : job.id)} className="btn-ghost">
                    {isExpanded ? "Hide Details" : "Details"}
                  </button>
                </div>

                {(String(user?.id) === String(job.posted_by) || user?.role === "admin") && (
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => setEditingJob(job)} className="btn-secondary" style={{ padding: "6px 10px", fontSize: 12 }}>
                      Edit
                    </button>
                    <button onClick={() => handleDelete(job.id)} className="btn-danger" style={{ padding: "6px 10px" }}>
                      <IconTrash size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default JobsPage;
