// src/pages/JobsPage.js
import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { useAuth } from "../App";
import {
  normalizeApplyUrl,
  extractApplyUrl,
  extractApplyEmail,
  parseReferralPost,
  formatReferralPost,
} from "../utils/referralParser";

const inferExperienceLevel = (text) => {
  if (!text) return "";
  if (/\b(lead|principal|staff|architect|head|manager|[789]\+\s*yrs?)\b/i.test(text)) {
    return "Lead";
  }
  if (/\b(senior|sr\.?|[456]\+\s*yrs?|[3-6]\s*years?)\b/i.test(text)) {
    return "Senior";
  }
  if (/\b(entry|fresher|intern|internship|graduate|jr\.?|junior|0\s*[-–]\s*[12]|202[4-7])\b/i.test(text)) {
    return "Entry-level";
  }
  return "";
};

const inferJobType = (text) => {
  if (!text) return "";
  if (/\bintern(?:ship)?\b/i.test(text)) return "Internship";
  if (/\bpart[- ]time\b/i.test(text)) return "Part-time";
  if (/\bcontract(?:or)?\b/i.test(text)) return "Contract";
  if (/\bfull[- ]time\b/i.test(text)) return "Full-time";
  return "";
};

// --- JOB FORM MODAL ---
const JobFormModal = ({ job, onClose, onSuccess }) => {
  const { user } = useAuth();
  const isEdit = !!job;
  const [form, setForm] = useState(
    job
      ? { ...job, applyLink: job.apply_link || "" }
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
  const [rawPasteText, setRawPasteText] = useState("");
  const [showAutoFill, setShowAutoFill] = useState(!isEdit);
  const [shareToFeed, setShareToFeed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleAutoFill = () => {
    const trimmed = rawPasteText.trim();
    if (!trimmed) {
      toast.error("Paste job or referral text first");
      return;
    }

    const parsed = parseReferralPost(trimmed);
    const detectedUrl = parsed.applyUrl || extractApplyUrl(trimmed);
    const detectedEmail = parsed.applyEmail || extractApplyEmail(trimmed);
    const detectedApply = detectedUrl || detectedEmail;
    const inferredLevel = inferExperienceLevel(
      `${parsed.eligibility} ${parsed.role} ${trimmed}`
    );
    const inferredType = inferJobType(`${parsed.role} ${trimmed}`);

    setForm((prev) => ({
      ...prev,
      title: parsed.role || prev.title,
      company: parsed.company || prev.company,
      location: parsed.location || prev.location,
      experienceLevel: inferredLevel || prev.experienceLevel,
      jobType: inferredType || prev.jobType,
      applyLink: detectedApply || prev.applyLink,
      description: parsed.notes || trimmed || prev.description,
    }));

    toast.success("Form auto-filled!");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Please create an account to post or edit jobs!");
      return;
    }

    const rawApply = (form.applyLink || "").trim();
    const detectedEmail = extractApplyEmail(rawApply);
    const normalizedUrl = detectedEmail ? "" : normalizeApplyUrl(rawApply);

    if (rawApply && !detectedEmail && !normalizedUrl) {
      toast.error("Enter a valid application URL or HR email address");
      return;
    }

    const payload = {
      ...form,
      applyLink: detectedEmail || normalizedUrl || rawApply,
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await axios.put(`/api/jobs/${job.id}`, payload);
        toast.success("Job updated!");
      } else {
        await axios.post("/api/jobs", payload);
        if (shareToFeed) {
          try {
            const feedContent = formatReferralPost({
              role: payload.title,
              company: payload.company,
              location: payload.location,
              eligibility: [payload.jobType, payload.experienceLevel]
                .filter(Boolean)
                .join(" • "),
              applyLink: normalizedUrl,
              applyEmail: detectedEmail,
              notes: payload.description,
            });
            await axios.post("/api/posts", { content: feedContent });
            toast.success("Job posted & shared to Home Feed!");
          } catch (feedErr) {
            toast.success("Job posted! (Could not share to Home Feed)");
          }
        } else {
          toast.success("Job posted!");
        }
      }
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save job");
      setSubmitting(false);
    }
  };

  return (
    <div className="job-modal-overlay">
      <div className="card job-modal-card">
        <div className="job-modal-header">
          <h2 style={{ margin: 0 }}>{isEdit ? "Edit Job" : "Post a Job"}</h2>
          <button
            type="button"
            className="job-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        {!isEdit && (
          <div className="job-autofill-box">
            <button
              type="button"
              className="job-autofill-toggle"
              onClick={() => setShowAutoFill((prev) => !prev)}
            >
              <span>
                <i className="fas fa-magic" aria-hidden="true"></i> Paste Raw Job / Referral Text to Auto-Fill
              </span>
              <i
                className={showAutoFill ? "fas fa-chevron-up" : "fas fa-chevron-down"}
                aria-hidden="true"
              ></i>
            </button>

            {showAutoFill && (
              <div className="job-autofill-body">
                <textarea
                  className="input-box"
                  rows={3}
                  placeholder="Paste WhatsApp/LinkedIn referral text (Company, Role, Location, Apply Link or Email)..."
                  value={rawPasteText}
                  onChange={(e) => setRawPasteText(e.target.value)}
                  style={{ marginBottom: 8 }}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleAutoFill}
                  style={{ width: "100%", minHeight: "40px" }}
                >
                  <i className="fas fa-wand-magic-sparkles" aria-hidden="true"></i> Auto-Fill Form
                </button>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="job-title">Job Title *</label>
          <input
            id="job-title"
            className="input-box"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <label htmlFor="job-company">Company *</label>
          <input
            id="job-company"
            className="input-box"
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            required
          />

          <label htmlFor="job-location">Location</label>
          <input
            id="job-location"
            className="input-box"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />

          <div className="job-form-row">
            <div style={{ flex: 1, minWidth: 0 }}>
              <label htmlFor="job-type">Job Type</label>
              <select
                id="job-type"
                className="input-box"
                value={form.jobType}
                onChange={(e) => setForm({ ...form, jobType: e.target.value })}
                required
              >
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Contract</option>
                <option>Internship</option>
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <label htmlFor="job-level">Level</label>
              <select
                id="job-level"
                className="input-box"
                value={form.experienceLevel}
                onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                required
              >
                <option>Entry-level</option>
                <option>Mid-level</option>
                <option>Senior</option>
                <option>Lead</option>
              </select>
            </div>
          </div>

          <label htmlFor="job-salary">Salary Range</label>
          <input
            id="job-salary"
            className="input-box"
            value={form.salaryRange}
            onChange={(e) => setForm({ ...form, salaryRange: e.target.value })}
          />

          <label htmlFor="job-apply-link">Application Link or HR Email *</label>
          <input
            id="job-apply-link"
            className="input-box"
            type="text"
            value={form.applyLink || ""}
            onChange={(e) => setForm({ ...form, applyLink: e.target.value })}
            required
            placeholder="https://careers.company.com/... or hr@company.com"
          />

          <label htmlFor="job-description">Job Description *</label>
          <textarea
            id="job-description"
            className="input-box"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />

          <label htmlFor="job-requirements">Requirements</label>
          <textarea
            id="job-requirements"
            className="input-box"
            rows={3}
            value={form.requirements}
            onChange={(e) => setForm({ ...form, requirements: e.target.value })}
          />

          {!isEdit && (
            <label className="job-share-checkbox">
              <input
                type="checkbox"
                checked={shareToFeed}
                onChange={(e) => setShareToFeed(e.target.checked)}
                disabled={submitting}
              />
              <span>Also post referral card to Home Feed</span>
            </label>
          )}

          <div className="job-modal-actions">
            <button
              type="submit"
              className="btn-primary"
              style={{ flex: 1 }}
              disabled={submitting}
            >
              {submitting ? "Saving..." : "Save Job"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1 }}
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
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

  const applyEmail = extractApplyEmail(job.apply_link);
  const applyUrl = applyEmail ? "" : normalizeApplyUrl(job.apply_link);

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

  const handleCopyEmail = () => {
    if (!applyEmail) return;
    navigator.clipboard.writeText(applyEmail);
    toast.success("HR email copied!");
  };

  const canManage = user?.id === job.posted_by || user?.role === "admin";

  return (
    <div className="card job-card">
      <div className="job-card-header">
        <div style={{ minWidth: 0, flex: 1 }}>
          <h3 className="job-card-title">{job.title}</h3>
          <p className="job-card-company">
            <strong>{job.company}</strong>
          </p>
        </div>
        {job.job_type && (
          <span className="badge-hiring">{job.job_type}</span>
        )}
      </div>

      <div className="job-card-pills">
        {job.location && (
          <span className="job-tag job-tag-blue">
            <i className="fas fa-map-marker-alt" aria-hidden="true"></i> {job.location}
          </span>
        )}
        {job.experience_level && (
          <span className="job-tag job-tag-purple">
            <i className="fas fa-chart-line" aria-hidden="true"></i> {job.experience_level}
          </span>
        )}
        {job.salary_range && (
          <span className="job-tag job-tag-green">
            <i className="fas fa-money-bill-wave" aria-hidden="true"></i> {job.salary_range}
          </span>
        )}
      </div>

      {expanded && (
        <div className="job-card-details">
          <h4>Description</h4>
          <p className="job-card-copy">{job.description}</p>
          {job.requirements && (
            <>
              <h4>Requirements</h4>
              <p className="job-card-copy">{job.requirements}</p>
            </>
          )}

          {(applyUrl || applyEmail) && (
            <div className="job-apply-meta">
              <span className="job-apply-meta-label">
                {applyEmail ? "HR Email:" : "Application Link:"}
              </span>
              {applyEmail ? (
                <a href={`mailto:${applyEmail}`}>{applyEmail}</a>
              ) : (
                <a href={applyUrl} target="_blank" rel="noopener noreferrer">
                  {applyUrl}
                </a>
              )}
            </div>
          )}

          <p className="job-posted-by">
            Posted by: {job.first_name} {job.last_name}
          </p>
        </div>
      )}

      <div className="job-card-actions">
        {applyUrl && (
          <a
            href={applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary job-apply-btn"
          >
            Apply Now <i className="fas fa-external-link-alt" aria-hidden="true"></i>
          </a>
        )}

        {applyEmail && (
          <>
            <a
              href={`mailto:${applyEmail}`}
              className="btn-primary job-apply-btn"
            >
              <i className="fas fa-envelope" aria-hidden="true"></i> Email HR
            </a>
            <button
              type="button"
              className="btn-secondary job-copy-btn"
              onClick={handleCopyEmail}
            >
              <i className="far fa-copy" aria-hidden="true"></i> Copy
            </button>
          </>
        )}

        <button
          type="button"
          className="btn-secondary"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show Less" : "View Details"}
        </button>

        {canManage && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowEditModal(true)}
          >
            <i className="fas fa-edit" aria-hidden="true"></i> Edit
          </button>
        )}
        {canManage && (
          <button
            type="button"
            className="btn-danger"
            onClick={handleDeleteJob}
            aria-label="Delete job"
          >
            <i className="fas fa-trash" aria-hidden="true"></i>
          </button>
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

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "50px", color: "var(--text-muted)" }}>
        Loading jobs...
      </div>
    );
  }

  return (
    <div className="page-container">
      <Toaster />
      <div className="jobs-page-header">
        <div>
          <h1 style={{ margin: 0 }}>Job Board</h1>
          <p className="jobs-page-subtitle">
            Alumni-shared roles, referrals, and internships.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          <i className="fas fa-plus" aria-hidden="true"></i> Post Job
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

      {jobs.length === 0 ? (
        <div className="card">
          <p style={{ textAlign: "center", color: "var(--text-muted)", margin: 0 }}>
            No jobs posted yet.
          </p>
        </div>
      ) : (
        <div className="jobs-list">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} onJobDeleted={loadJobs} />
          ))}
        </div>
      )}
    </div>
  );
};

export default JobsPage;
