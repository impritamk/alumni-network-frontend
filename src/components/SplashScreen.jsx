import React, { useEffect, useState } from "react";

/**
 * Branded full-screen splash/loader shown during initial session hydration.
 * Smoothly fades out once loading completes and includes a hard safety timeout
 * so it never hangs indefinitely.
 */
const SplashScreen = ({ active, maxWaitMs = 4500 }) => {
  const [timedOut, setTimedOut] = useState(false);
  const shouldShow = active && !timedOut;
  const [rendered, setRendered] = useState(shouldShow);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!active) {
      setTimedOut(false);
      return undefined;
    }
    const safetyTimer = setTimeout(() => {
      setTimedOut(true);
    }, maxWaitMs);
    return () => clearTimeout(safetyTimer);
  }, [active, maxWaitMs]);

  useEffect(() => {
    if (shouldShow) {
      setRendered(true);
      setExiting(false);
      return undefined;
    }

    setExiting(true);
    const timer = setTimeout(() => {
      setRendered(false);
    }, 180);
    return () => clearTimeout(timer);
  }, [shouldShow]);

  if (!rendered) return null;

  const isDark =
    typeof document !== "undefined" &&
    (document.body.classList.contains("dark-mode") ||
      localStorage.getItem("theme") === "dark");

  return (
    <div
      className={`ca-splash ${exiting ? "ca-splash--exit" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Loading ConnectAlumni"
    >
      <div className="ca-splash-glow" aria-hidden="true" />
      <div className="ca-splash-content">
        <div className="ca-splash-emblem">
          <img
            src="/logo-connectalumni.svg"
            alt="ConnectAlumni Logo"
            className="ca-splash-logo"
            style={{ filter: isDark ? "invert(1) brightness(2)" : "none" }}
          />
        </div>
        <h1 className="ca-splash-title">
          Connect<span className="ca-splash-accent">Alumni</span>
        </h1>
        <p className="ca-splash-subtitle">Chaibasa Engineering College</p>
        <div className="ca-splash-progress" aria-hidden="true">
          <div className="ca-splash-progress-bar" />
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
