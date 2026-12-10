// src/pages/EditProfile.js
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "../App";
import { Avatar, IconCheckVerified, IconMapPin, IconPlus, IconX } from "../components/Icons";
import {
  getPosts,
  getApplications,
  getConnectionsState,
  getEvents,
  isDemoSession,
} from "../services/dataService";

const EditProfile = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    headline: "",
    bio: "",
    location: "",
    company: "",
    collegeName: "Chaibasa Engineering College",
    passoutYear: 2026,
    studentId: "",
    mobileNo: "",
    branch: "CSE",
    linkedinUrl: "",
    githubUrl: "",
    openTo: "Looking for Opportunities",
    skills: ["React", "Node.js", "PostgreSQL"],
  });
  const [newSkill, setNewSkill] = useState("");
  const [saving, setSaving] = useState(false);
  const [activity, setActivity] = useState({ posts: 0, connections: 0, applications: 0, rsvps: 0 });

  useEffect(() => {
    if (user) {
      setForm({
        firstName: user.first_name || "",
        lastName: user.last_name || "",
        headline: user.headline || "",
        bio: user.bio || "",
        location: user.location || "",
        company: user.company || "",
        collegeName: user.college_name || "Chaibasa Engineering College",
        passoutYear: user.passout_year || 2026,
        studentId: user.student_id || "",
        mobileNo: user.mobile_no || "",
        branch: user.branch || "CSE",
        linkedinUrl: user.linkedin_url || "",
        githubUrl: user.github_url || "",
        openTo: user.open_to || "",
        skills: Array.isArray(user.skills) ? user.skills : ["React", "Node.js", "TypeScript"],
      });
    }
  }, [user]);

  useEffect(() => {
    const loadStats = async () => {
      const posts = await getPosts();
      const myPosts = posts.filter((p) => String(p.user_id) === String(user?.id)).length;
      const conns = getConnectionsState().accepted.length;
      const apps = Object.keys(getApplications()).length;
      const rsvps = getEvents().filter((e) => e.rsvpStatus === "going").length;
      setActivity({ posts: myPosts, connections: conns, applications: apps, rsvps });
    };
    if (user) loadStats();
  }, [user]);

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (!form.skills.includes(trimmed)) {
      setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    }
    setNewSkill("");
  };

  const handleRemoveSkill = (skill) => {
    setForm((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const updatedFields = {
      first_name: form.firstName,
      last_name: form.lastName,
      headline: form.headline,
      bio: form.bio,
      location: form.location,
      company: form.company,
      college_name: form.collegeName,
      passout_year: Number(form.passoutYear) || 2026,
      student_id: form.studentId,
      mobile_no: form.mobileNo,
      branch: form.branch,
      linkedin_url: form.linkedinUrl,
      github_url: form.githubUrl,
      open_to: form.openTo,
      skills: form.skills,
    };

    if (!isDemoSession()) {
      try {
        await axios.put("/api/users/profile", form);
      } catch {}
    }

    updateUser(updatedFields);
    setSaving(false);
    toast.success("Portfolio card & profile saved!");
  };

  const handleDeleteAccount = async () => {
    if (isDemoSession()) {
      toast.error("Resetting demo session instead — logging out.");
      logout();
      navigate("/login");
      return;
    }
    if (!window.confirm("Permanently delete your account? This cannot be undone.")) return;
    try {
      await axios.delete("/api/users/account");
      toast.success("Account deleted");
      logout();
      navigate("/login");
    } catch {
      toast.error("Failed to delete account");
    }
  };

  return (
    <div style={{ maxWidth: 740, margin: "0 auto" }}>
      <div style={{ marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Profile & Portfolio Card</h1>
        <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
          Manage your verified CEC identity, skills & AI mentor matching preferences
        </p>
      </div>

      {/* Live Portfolio Card Preview */}
      <div className="card" style={{ padding: 20, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Avatar firstName={form.firstName} lastName={form.lastName} size={60} seed={user?.id} />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <h2 style={{ margin: 0, fontSize: 19 }}>
                  {form.firstName || "First"} {form.lastName || "Last"}
                </h2>
                <IconCheckVerified size={16} />
                <span className="badge badge-indigo">Batch {form.passoutYear}</span>
              </div>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", marginTop: 3 }}>
                {form.headline || "Add a crisp role or builder headline"}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {form.branch && <span className="badge badge-neutral">{form.branch}</span>}
                {form.company && <span className="badge badge-neutral">{form.company}</span>}
                {form.location && (
                  <span className="badge badge-neutral">
                    <IconMapPin size={11} /> {form.location}
                  </span>
                )}
                {form.openTo && <span className="badge badge-emerald">{form.openTo}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Skills Preview */}
        {form.skills.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
            {form.skills.map((s) => (
              <span key={s} className="badge badge-neutral">{s}</span>
            ))}
          </div>
        )}

        {/* Activity History Strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 10,
            marginTop: 16,
            paddingTop: 14,
            borderTop: "1px solid var(--border-color)",
          }}
        >
          {[
            { label: "Posts", value: activity.posts },
            { label: "Connections", value: activity.connections },
            { label: "Applications", value: activity.applications },
            { label: "Event RSVPs", value: activity.rsvps },
          ].map((stat) => (
            <div key={stat.label} className="surface-subtle" style={{ padding: "8px 10px", textAlign: "center" }}>
              <div className="font-display" style={{ fontSize: 18, fontWeight: 800 }}>{stat.value}</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Editor Form */}
      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: 14 }}>Edit Details</h3>
        <form onSubmit={submit}>
          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>First Name *</label>
              <input className="input-box" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Last Name *</label>
              <input className="input-box" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
            </div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 600 }}>Headline / Current Role</label>
          <input className="input-box" placeholder="e.g. SDE-1 at Razorpay • React & Systems" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>College *</label>
              <input className="input-box" value={form.collegeName} onChange={(e) => setForm({ ...form, collegeName: e.target.value })} required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Passout Batch Year</label>
              <input type="number" className="input-box" value={form.passoutYear} onChange={(e) => setForm({ ...form, passoutYear: e.target.value })} />
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Branch</label>
              <select className="input-box" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
                <option value="">Select Branch</option>
                <option value="CSE">CSE</option>
                <option value="ECE">ECE</option>
                <option value="EE">EE</option>
                <option value="ME">ME</option>
                <option value="CE">CE</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Networking Goal</label>
              <select className="input-box" value={form.openTo} onChange={(e) => setForm({ ...form, openTo: e.target.value })}>
                <option value="Looking for Opportunities">Looking for Opportunities</option>
                <option value="Offering Referrals & Mentorship">Offering Referrals & Mentorship</option>
                <option value="Hiring for my Team">Hiring for my Team</option>
                <option value="Collaborating on Projects">Collaborating on Projects</option>
                <option value="General Networking">General Networking</option>
              </select>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Current Company / Org</label>
              <input className="input-box" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Location</label>
              <input className="input-box" placeholder="Bengaluru, India" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
          </div>

          {/* Skills Manager */}
          <label style={{ fontSize: 12, fontWeight: 600 }}>Skills (used by ConnectAI Mentor Matcher)</label>
          <div style={{ display: "flex", gap: 8, marginTop: 6, marginBottom: 10 }}>
            <input
              type="text"
              className="input-box"
              placeholder="Add a skill (e.g. Kubernetes, SQL, Next.js)..."
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              style={{ margin: 0, flex: 1 }}
            />
            <button type="button" onClick={handleAddSkill} className="btn-secondary">
              <IconPlus size={14} /> Add
            </button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
            {form.skills.map((skill) => (
              <span key={skill} className="badge badge-indigo" style={{ paddingRight: 6 }}>
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0, display: "inline-flex" }}
                >
                  <IconX size={12} />
                </button>
              </span>
            ))}
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>LinkedIn URL</label>
              <input type="url" className="input-box" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>GitHub / Portfolio URL</label>
              <input type="url" className="input-box" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} />
            </div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 600 }}>Bio / About</label>
          <textarea className="input-box" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />

          <button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={saving}>
            {saving ? "Saving..." : "Save Portfolio Changes"}
          </button>
        </form>
      </div>

      {/* Danger / Session Zone */}
      <div className="card" style={{ borderColor: "rgba(220, 38, 38, 0.25)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h4 style={{ margin: 0, color: "var(--danger)" }}>Account Actions</h4>
          <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--text-muted)" }}>
            Sign out of your workspace or permanently delete your account.
          </p>
        </div>
        <button onClick={handleDeleteAccount} className="btn-danger">
          {isDemoSession() ? "Exit Demo Workspace" : "Delete Account"}
        </button>
      </div>
    </div>
  );
};

export default EditProfile;
