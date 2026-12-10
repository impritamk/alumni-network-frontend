// src/pages/EditProfile.js
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "../App";
import { Avatar } from "../components/Icons";

const EditProfile = () => {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    headline: "",
    bio: "",
    location: "",
    company: "",
    collegeName: "",
    studentId: "",
    mobileNo: "",
    branch: "",
    linkedinUrl: "",
    githubUrl: "",
    openTo: "",
  });
  const [saving, setSaving] = useState(false);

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
        studentId: user.student_id || "",
        mobileNo: user.mobile_no || "",
        branch: user.branch || "",
        linkedinUrl: user.linkedin_url || "",
        githubUrl: user.github_url || "",
        openTo: user.open_to || "",
      });
    }
  }, [user]);

  const submit = async (e) => {
    e.preventDefault();
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Guest profiles cannot be modified. Please create your own account!");
      return;
    }
    setSaving(true);
    try {
      await axios.put("/api/users/profile", form);
      await refreshUser();
      toast.success("Updated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Guest accounts cannot be deleted.");
      return;
    }
    const confirmed = window.confirm("Are you sure you want to delete your account? This action cannot be undone.");
    if (!confirmed) return;
    const doubleConfirm = window.confirm(
      "This will permanently delete all your data including jobs, applications, and profile. Proceed?"
    );
    if (!doubleConfirm) return;
    try {
      await axios.delete("/api/users/account");
      toast.success("Account deleted successfully!");
      logout();
      navigate("/login");
    } catch (err) {
      toast.error("Failed to delete account");
    }
  };

  return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      <div style={{ marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Edit Profile</h1>
        <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
          Keep your alumni details updated so batchmates and recruiters can find you
        </p>
      </div>

      <div className="card" style={{ display: "flex", alignItems: "center", gap: 14, padding: 16 }}>
        <Avatar firstName={form.firstName} lastName={form.lastName} size={52} seed={user?.id} />
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{form.firstName} {form.lastName}</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{form.headline || "Add a headline below"}</div>
          <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            {user?.passout_year && <span className="badge badge-neutral">Batch {user.passout_year}</span>}
            {form.branch && <span className="badge badge-neutral">{form.branch}</span>}
            {form.openTo && <span className="badge badge-indigo">{form.openTo}</span>}
          </div>
        </div>
      </div>

      <div className="card">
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
          <input className="input-box" placeholder="e.g., Software Engineer at Google" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>College Name *</label>
              <input className="input-box" value={form.collegeName} onChange={(e) => setForm({ ...form, collegeName: e.target.value })} required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Student ID / Univ. Roll No. (Optional)</label>
              <input className="input-box" placeholder="e.g., 239001001132" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} />
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Branch (Optional)</label>
              <select className="input-box" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
                <option value="">Select Branch</option>
                <option value="CSE">Computer Science & Engineering (CSE)</option>
                <option value="EE">Electrical Engineering (EE)</option>
                <option value="ECE">Electronics & Communication (ECE)</option>
                <option value="CE">Civil Engineering (CE)</option>
                <option value="ME">Mechanical Engineering (ME)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Networking Goals (I am open to...)</label>
              <select className="input-box" value={form.openTo} onChange={(e) => setForm({ ...form, openTo: e.target.value })}>
                <option value="">Select a goal</option>
                <option value="Offering Referrals & Mentorship">Offering Referrals & Mentorship</option>
                <option value="Looking for Opportunities">Looking for Opportunities</option>
                <option value="Hiring for my Team">Hiring for my Team</option>
                <option value="General Networking">General Networking</option>
                <option value="Collaborating on Projects">Collaborating on Projects</option>
              </select>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Company (Optional)</label>
              <input className="input-box" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Location (Optional)</label>
              <input className="input-box" placeholder="e.g., Bangalore, India" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>LinkedIn URL (Optional)</label>
              <input type="url" className="input-box" placeholder="https://linkedin.com/in/..." value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>GitHub / Portfolio URL (Optional)</label>
              <input type="url" className="input-box" placeholder="https://github.com/..." value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} />
            </div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 600 }}>Mobile Number (Optional)</label>
          <input className="input-box" type="tel" placeholder="+91 9876543210" value={form.mobileNo} onChange={(e) => setForm({ ...form, mobileNo: e.target.value })} />

          <label style={{ fontSize: 12, fontWeight: 600 }}>About / Bio (Optional)</label>
          <textarea className="input-box" rows={4} placeholder="Tell the network about yourself..." value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />

          <button className="btn-primary" style={{ width: "100%", marginTop: 6 }} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>

      <div className="card" style={{ borderColor: "rgba(220, 38, 38, 0.28)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h4 style={{ margin: 0, color: "var(--danger)" }}>Danger Zone</h4>
          <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--text-muted)" }}>
            Permanently delete your account and all associated data.
          </p>
        </div>
        <button className="btn-danger" onClick={handleDeleteAccount}>Delete My Account</button>
      </div>
    </div>
  );
};

export default EditProfile;
