// src/pages/LoginPage.js
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../App";

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGuestLoading, setIsGuestLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(email, password);
      toast.success("Login successful!");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async (e) => {
    e.preventDefault();
    setIsGuestLoading(true);
    try {
      await login("alumninetworkplatform@gmail.com", "Guest123!");
      toast.success("Welcome, Guest!");
      navigate("/");
    } catch (err) {
      toast.error("Guest login failed.");
      setIsGuestLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div className="card" style={{ maxWidth: 420, width: "100%", padding: 28 }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--text-main)", fontWeight: 800, fontSize: 18 }}>
            <img src="/logo-connectalumni.svg" alt="Logo" style={{ width: 30, height: 30 }} />
            <span className="font-display">Connect<span style={{ color: "var(--primary)" }}>Alumni</span></span>
          </Link>
          <h2 style={{ margin: "12px 0 4px", fontSize: 21 }}>Login</h2>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>Sign in to your alumni network</p>
        </div>

        <form onSubmit={submit}>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Email</label>
          <input
            className="input-box"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading || isGuestLoading}
          />

          <label style={{ fontSize: 12, fontWeight: 600 }}>Password</label>
          <div style={{ position: "relative" }}>
            <input
              className="input-box"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading || isGuestLoading}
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

          <button className="btn-primary" style={{ width: "100%", marginTop: 4 }} disabled={isLoading || isGuestLoading}>
            {isLoading ? "Logging in..." : "Login"}
          </button>

          <button
            type="button"
            className="btn-secondary"
            style={{ width: "100%", marginTop: 10 }}
            disabled={isLoading || isGuestLoading}
            onClick={handleGuestLogin}
          >
            {isGuestLoading ? "Logging in..." : "Login as Guest"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: "var(--text-muted)" }}>
          Don't have an account? <Link to="/register" style={{ fontWeight: 600 }}>Register</Link> {" | "}
          <Link to="/forgot-password" style={{ fontWeight: 600 }}>Forgot Password?</Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
