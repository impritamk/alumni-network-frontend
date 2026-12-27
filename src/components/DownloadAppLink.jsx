import React from "react";
import { Capacitor } from "@capacitor/core";

export const APKPURE_APP_URL =
  "https://apkpure.com/p/app.vercel.alumni_network_frontend_sepia.twa";

const isRunningInNativeApp = () => {
  try {
    return Boolean(Capacitor && Capacitor.isNativePlatform());
  } catch (err) {
    return false;
  }
};

/**
 * Clean, non-intrusive "Download Android App" link pointing to APKPure.
 * Automatically hidden when running inside the native Capacitor app.
 */
const DownloadAppLink = ({ variant = "button", className = "", style = {} }) => {
  if (isRunningInNativeApp()) {
    return null;
  }

  if (variant === "card") {
    return (
      <a
        href={APKPURE_APP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`download-app-card ${className}`.trim()}
        style={style}
      >
        <span className="download-app-icon" aria-hidden="true">
          <i className="fab fa-android" />
        </span>
        <span className="download-app-copy">
          <span className="download-app-title">Download Android App</span>
          <span className="download-app-sub">Get ConnectAlumni on APKPure</span>
        </span>
        <i className="fas fa-external-link-alt download-app-arrow" aria-hidden="true" />
      </a>
    );
  }

  if (variant === "pill") {
    return (
      <a
        href={APKPURE_APP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`download-app-pill ${className}`.trim()}
        style={style}
      >
        <i className="fab fa-android" aria-hidden="true" />
        <span>Download Android App</span>
      </a>
    );
  }

  return (
    <a
      href={APKPURE_APP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`download-app-btn ${className}`.trim()}
      style={style}
    >
      <i className="fab fa-android" aria-hidden="true" />
      <span>Download Android App</span>
    </a>
  );
};

export default DownloadAppLink;
