// src/pages/RegisterPage.js
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../App";

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    collegeName: "Chaibasa Engineering College",
    passoutYear: new Date().getFullYear(),
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await register(form);
      if (res?.offlineDemo) {
        toast.success("Account created in local workspace!");
        navigate("/");
        return;
      }
      localStorage.setItem("pendingEmail", form.email.toLowerCase().trim());
      toast.success("Verification OTP sent!");
      navigate("/verify-otp");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div className="card" style={{ maxWidth: 460, width: "100%", padding: 28 }}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <h2 style={{ margin: "0 0 4px", fontSize: 21 }}>Join ConnectAlumni</h2>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>Create your verified student or alumni profile</p>
        </div>

        <form onSubmit={submit}>
          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>First Name</label>
              <input className="input-box" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required disabled={isSubmitting} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Last Name</label>
              <input className="input-box" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required disabled={isSubmitting} />
            </div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 600 }}>Email</label>
          <input className="input-box" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required disabled={isSubmitting} />

          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>College</label>
              <input className="input-box" value={form.collegeName} onChange={(e) => setForm({ ...form, collegeName: e.target.value })} required disabled={isSubmitting} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Passout Year</label>
              <input className="input-box" type="number" value={form.passoutYear} onChange={(e) => setForm({ ...form, passoutYear: e.target.value })} required disabled={isSubmitting} />
            </div>
          </div>

          <label style={{ fontSize: 12, fontWeight: 600 }}>Password</label>
          <div style={{ position: "relative" }}>
            <input
              className="input-box"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              disabled={isSubmitting}
              style={{ paddingRight: 60 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="btn-ghost"
              style={{ position: "absolute", right: 6, top: 10, padding: "4px 8px", fontSize: 12 }}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <label style={{ fontSize: 12, fontWeight: 600 }}>Confirm Password</label>
          <input
            className="input-box"
            type={showPassword ? "text" : "password"}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required
            disabled={isSubmitting}
          />

          <button className="btn-primary" style={{ width: "100%", padding: "10px 16px", marginTop: 4 }} disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: "var(--text-muted)" }}>
          Already have an account? <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
