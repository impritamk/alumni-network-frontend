// src/pages/NotFoundPage.js
import React from "react";
import { Link } from "react-router-dom";

const NotFoundPage = () => {
  return (
    <div style={{ minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card" style={{ maxWidth: 440, textAlign: "center", padding: 36 }}>
        <span className="badge badge-indigo" style={{ marginBottom: 12 }}>404</span>
        <h1 style={{ margin: "0 0 8px", fontSize: 24 }}>Page not found</h1>
        <p style={{ color: "var(--text-muted)", fontSize: 14, lineHeight: 1.55, marginBottom: 20 }}>
          The page you are looking for does not exist or has moved within ConnectAlumni.
        </p>
        <Link to="/" className="btn-primary">Return to Home Feed</Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
