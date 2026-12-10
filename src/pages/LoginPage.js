// src/pages/LoginPage.js
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../App";
import { IconSparkles } from "../components/Icons";

const LoginPage = () => {
  const { login, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid credentials");
      setIsLoading(false);
    }
  };

  const handleInstantDemo = () => {
    loginAsDemo();
    toast.success("Signed in to Interactive Workspace!");
    navigate("/");
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div className="card" style={{ maxWidth: 420, width: "100%", padding: 28 }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--text-main)", fontWeight: 800, fontSize: 18 }}>
            <img src="/logo-connectalumni.svg" alt="Logo" style={{ width: 30, height: 30 }} />
            <span className="font-display">Connect<span style={{ color: "var(--primary)" }}>Alumni</span></span>
          </Link>
          <h2 style={{ margin: "12px 0 4px", fontSize: 21 }}>Sign in to your account</h2>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>Chaibasa Engineering College Network</p>
        </div>

        <form onSubmit={submit}>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Email</label>
          <input
            className="input-box"
            type="email"
            placeholder="you@cec-alumni.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
          />

          <label style={{ fontSize: 12, fontWeight: 600 }}>Password</label>
          <div style={{ position: "relative" }}>
            <input
              className="input-box"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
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

          <button className="btn-primary" style={{ width: "100%", padding: "10px 16px", marginTop: 4 }} disabled={isLoading}>
            {isLoading ? "Signing in..." : "Sign In"}
          </button>

          <button
            type="button"
            onClick={handleInstantDemo}
            className="btn-ai"
            style={{ width: "100%", justifyContent: "center", padding: "10px 16px", marginTop: 10 }}
          >
            <IconSparkles size={15} /> Instant Demo Workspace (No Setup)
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: "var(--text-muted)" }}>
          New here? <Link to="/register" style={{ fontWeight: 600 }}>Create account</Link>
          {" • "}
          <Link to="/forgot-password" style={{ fontWeight: 600 }}>Forgot password?</Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
