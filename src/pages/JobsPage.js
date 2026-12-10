// src/pages/JobsPage.js
import React, { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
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
} from "../components/Icons";
import { parseJobDescriptionText } from "../utils/connectAi";

// --- JOB FORM MODAL ---
const JobFormModal = ({ job, onClose, onSuccess }) => {
  const { user } = useAuth();
  const isEdit = !!job;
  const [form, setForm] = useState(
    job
      ? {
          ...job,
          jobType: job.job_type || "Full-time",
          experienceLevel: job.experience_level || "Mid-level",
          salaryRange: job.salary_range || "",
          applyLink: job.apply_link || "",
        }
      : {
          title: "",
          company: "",
          description: "",
          requirements: "",
          location: "",
          salaryRange: "",
          jobType: "Full-time",
          experienceLevel: "Mid-level",
          applyLink: "",
        }
  );
  const [rawPaste, setRawPaste] = useState("");
  const [showAIPaster, setShowAIPaster] = useState(!isEdit);
  const [parsingAI, setParsingAI] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleAutoFill = async () => {
    if (!rawPaste.trim()) {
      toast.error("Paste a raw job or referral message first.");
      return;
    }
    setParsingAI(true);
    try {
      const extracted = await parseJobDescriptionText(rawPaste);
      if (extracted) {
        setForm((prev) => ({
          ...prev,
          title: extracted.title || prev.title,
          company: extracted.company || prev.company,
          location: extracted.location || prev.location,
          jobType: extracted.jobType || prev.jobType,
          experienceLevel: extracted.experienceLevel || prev.experienceLevel,
          salaryRange: extracted.salaryRange || prev.salaryRange,
          applyLink: extracted.applyLink || prev.applyLink,
          description: extracted.description || prev.description,
          requirements: extracted.requirements || prev.requirements,
        }));
        toast.success("Job fields auto-filled! Review before saving.");
      }
    } finally {
      setParsingAI(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Please create an account to post or edit jobs!");
      return;
    }
    setSubmitting(true);
    try {
      if (isEdit) {
        await axios.put(`/api/jobs/${job.id}`, form);
        toast.success("Job updated!");
      } else {
        await axios.post("/api/jobs", form);
        toast.success("Job posted!");
      }
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save job");
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid var(--border-color)" }}>
          <h3 style={{ margin: 0 }}>{isEdit ? "Edit Job" : "Post a Job / Referral"}</h3>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              onClick={() => setShowAIPaster((s) => !s)}
              className="btn-ai"
              style={{ padding: "5px 10px", fontSize: 12 }}
            >
              <IconSparkles size={13} /> {showAIPaster ? "Hide AI Formatter" : "AI Auto-Fill"}
            </button>
            <button onClick={onClose} className="btn-ghost"><IconX /></button>
          </div>
        </div>

        {showAIPaster && (
          <div className="surface-subtle" style={{ padding: 12, marginBottom: 16, borderColor: "var(--primary-border)" }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--primary)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
              <IconSparkles size={13} /> AI Job Description Formatter
            </div>
            <p style={{ margin: "0 0 8px", fontSize: 12, color: "var(--text-muted)" }}>
              Paste a raw Slack/LinkedIn/WhatsApp job blurb to extract Role, Company, Location, Compensation, and Tech Requirements.
            </p>
            <textarea
              className="input-box"
              rows={3}
              placeholder="e.g. Hiring SDE-1 at Razorpay in Bengaluru (18-22 LPA). Stack: React, TypeScript, Node.js. Apply at https://razorpay.com/jobs"
              value={rawPaste}
              onChange={(e) => setRawPaste(e.target.value)}
              style={{ marginBottom: 8, fontSize: 12.5 }}
            />
            <button
              type="button"
              onClick={handleAutoFill}
              disabled={parsingAI || !rawPaste.trim()}
              className="btn-primary"
              style={{ fontSize: 12, padding: "6px 12px" }}
            >
              <IconSparkles size={13} /> {parsingAI ? "Extracting..." : "Auto-Fill Details"}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Job Title *</label>
              <input className="input-box" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Company *</label>
              <input className="input-box" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required />
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Location</label>
              <input className="input-box" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Salary Range</label>
              <input className="input-box" value={form.salaryRange} onChange={(e) => setForm({ ...form, salaryRange: e.target.value })} />
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Job Type</label>
              <select className="input-box" value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })} required>
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Contract</option>
                <option>Internship</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Level</label>
              <select className="input-box" value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })} required>
                <option>Entry-level</option>
                <option>Mid-level</option>
                <option>Senior</option>
                <option>Lead</option>
              </select>
            </div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 600 }}>Application Link (URL) *</label>
          <input
            className="input-box"
            type="url"
            value={form.applyLink || ""}
            onChange={(e) => setForm({ ...form, applyLink: e.target.value })}
            required
            placeholder="https://careers.company.com/..."
          />

          <label style={{ fontSize: 12, fontWeight: 600 }}>Job Description *</label>
          <textarea className="input-box" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />

          <label style={{ fontSize: 12, fontWeight: 600 }}>Requirements</label>
          <textarea className="input-box" rows={3} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />

          <div style={{ display: "flex", gap: 10, marginTop: 8, justifyContent: "flex-end" }}>
            <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Save Job"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- JOB CARD ---
const JobCard = ({ job, onJobDeleted }) => {
  const [expanded, setExpanded] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const { user } = useAuth();

  const handleDeleteJob = async () => {
    if (window.confirm("Delete job?")) {
      try {
        await axios.delete(`/api/jobs/${job.id}`);
        toast.success("Deleted!");
        onJobDeleted();
      } catch (err) {
        toast.error("Failed to delete");
      }
    }
  };

  return (
    <div className="card card-interactive fade-in-up">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: "0 0 4px 0", fontSize: 16.5 }}>{job.title}</h3>
          <div style={{ color: "var(--text-secondary)", fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span>{job.company}</span>
            {job.location && (
              <span style={{ color: "var(--text-muted)", fontWeight: 400, display: "inline-flex", alignItems: "center", gap: 4 }}>
                • <IconMapPin size={12} /> {job.location}
              </span>
            )}
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
            {job.job_type && <span className="badge badge-indigo">{job.job_type}</span>}
            {job.experience_level && <span className="badge badge-neutral">{job.experience_level}</span>}
            {job.salary_range && <span className="badge badge-emerald">{job.salary_range}</span>}
          </div>

          {expanded && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border-color)", fontSize: 13.5 }}>
              <h4 style={{ margin: "0 0 6px" }}>Description</h4>
              <p style={{ lineHeight: 1.6, whiteSpace: "pre-wrap", margin: "0 0 12px" }}>{job.description}</p>
              {job.requirements && (
                <>
                  <h4 style={{ margin: "0 0 6px" }}>Requirements</h4>
                  <p style={{ lineHeight: 1.6, whiteSpace: "pre-wrap", margin: "0 0 12px" }}>{job.requirements}</p>
                </>
              )}
              {job.apply_link && (
                <div className="surface-subtle" style={{ padding: 10, marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginBottom: 3 }}>Application Link:</div>
                  <a href={job.apply_link} target="_blank" rel="noopener noreferrer" style={{ wordBreak: "break-all", fontSize: 13 }}>
                    {job.apply_link}
                  </a>
                </div>
              )}
              <div style={{ color: "var(--text-muted)", fontSize: 12.5 }}>
                Posted by: {job.first_name} {job.last_name}
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {String(user?.id) !== String(job.posted_by) && job.apply_link && (
            <a href={job.apply_link} target="_blank" rel="noopener noreferrer" className="btn-primary">
              Apply Now <IconExternal size={13} />
            </a>
          )}
          <button className="btn-secondary" onClick={() => setExpanded(!expanded)}>
            {expanded ? "Show Less" : "View Details"}
          </button>
        </div>

        {(String(user?.id) === String(job.posted_by) || user?.role === "admin") && (
          <div style={{ display: "flex", gap: 6 }}>
            <button className="btn-secondary" onClick={() => setShowEditModal(true)} style={{ padding: "6px 10px", fontSize: 12 }}>
              Edit
            </button>
            <button className="btn-danger" onClick={handleDeleteJob} style={{ padding: "6px 10px" }}>
              <IconTrash size={14} />
            </button>
          </div>
        )}
      </div>

      {showEditModal && (
        <JobFormModal
          job={job}
          onClose={() => setShowEditModal(false)}
          onSuccess={() => {
            setShowEditModal(false);
            onJobDeleted();
          }}
        />
      )}
    </div>
  );
};

// --- MAIN JOBS PAGE ---
const JobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");

  const loadJobs = useCallback(async () => {
    try {
      const res = await axios.get("/api/jobs");
      setJobs(res.data.jobs || []);
    } catch (err) {
      toast.error("Failed to load jobs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (typeFilter !== "All" && job.job_type !== typeFilter) return false;
      if (search.trim()) {
        const hay = `${job.title || ""} ${job.company || ""} ${job.location || ""} ${job.requirements || ""}`.toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [jobs, typeFilter, search]);

  if (loading) return <PageSkeleton />;

  return (
    <div style={{ maxWidth: 740, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Job Board</h1>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
            Verified opportunities & referral openings shared by alumni
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
          <IconPlus size={15} /> Post Job
        </button>
      </div>

      {showCreateModal && (
        <JobFormModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            loadJobs();
          }}
        />
      )}

      <div className="card" style={{ padding: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <span style={{ color: "var(--text-muted)" }}><IconSearch /></span>
          <input
            type="text"
            className="input-box"
            placeholder="Search by title, company, location, or skills..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ margin: 0, border: "none", background: "transparent", padding: "4px 0", boxShadow: "none" }}
          />
        </div>
        <div className="pill-tabs">
          {["All", "Full-time", "Internship", "Part-time", "Contract"].map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`pill-tab ${typeFilter === t ? "active" : ""}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 36 }}>
          <IconBriefcase size={24} />
          <p style={{ color: "var(--text-muted)", marginTop: 10 }}>
            {jobs.length === 0 ? "No jobs posted yet." : "No jobs match your filter."}
          </p>
        </div>
      ) : (
        <div>
          {filteredJobs.map((job) => (
            <JobCard key={job.id} job={job} onJobDeleted={loadJobs} />
          ))}
        </div>
      )}
    </div>
  );
};

export default JobsPage;
