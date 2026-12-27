import React from "react";

/**
 * Reusable green-tinted shimmer block with reduced-motion compliance.
 */
export const SkeletonBlock = ({
  width = "100%",
  height = "14px",
  borderRadius = "10px",
  className = "",
  style = {},
}) => (
  <div
    className={`skeleton ${className}`.trim()}
    style={{ width, height, borderRadius, ...style }}
    aria-hidden="true"
  />
);

/**
 * Feed page skeleton matching the 2-column Feed layout (composer + posts + sidebar).
 */
export const FeedSkeleton = ({ showSidebar = true, postCount = 3 }) => (
  <div
    className="page-container"
    style={{ maxWidth: 1100, margin: "0 auto" }}
    role="status"
    aria-busy="true"
    aria-label="Loading feed"
  >
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "25px",
        alignItems: "flex-start",
        justifyContent: "center",
      }}
    >
      <div style={{ flex: "1 1 600px", maxWidth: "700px", width: "100%" }}>
        {showSidebar && (
          <>
            <div style={{ marginBottom: "20px" }}>
              <SkeletonBlock width="240px" height="28px" style={{ marginBottom: 8 }} />
              <SkeletonBlock width="310px" height="16px" />
            </div>

            <div
              className="card"
              style={{
                display: "flex",
                gap: "15px",
                alignItems: "center",
                padding: "15px 20px",
                marginBottom: "20px",
              }}
            >
              <SkeletonBlock width="45px" height="45px" borderRadius="50%" style={{ flexShrink: 0 }} />
              <SkeletonBlock width="100%" height="46px" borderRadius="30px" />
              <SkeletonBlock width="24px" height="24px" borderRadius="6px" style={{ flexShrink: 0 }} />
            </div>
          </>
        )}

        {Array.from({ length: postCount }).map((_, idx) => (
          <div key={idx} className="card" style={{ marginBottom: "15px" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "16px" }}>
              <SkeletonBlock width="40px" height="40px" borderRadius="50%" style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <SkeletonBlock width="42%" height="15px" style={{ marginBottom: 6 }} />
                <SkeletonBlock width="28%" height="11px" />
              </div>
            </div>
            <SkeletonBlock width="100%" height="14px" style={{ marginBottom: 8 }} />
            <SkeletonBlock width="92%" height="14px" style={{ marginBottom: 8 }} />
            <SkeletonBlock width="68%" height="14px" style={{ marginBottom: 18 }} />
            <div
              style={{
                display: "flex",
                gap: "16px",
                borderTop: "1px solid var(--border-color)",
                paddingTop: "12px",
              }}
            >
              <SkeletonBlock width="76px" height="22px" borderRadius="8px" />
              <SkeletonBlock width="94px" height="22px" borderRadius="8px" />
              <SkeletonBlock width="70px" height="22px" borderRadius="8px" />
            </div>
          </div>
        ))}
      </div>

      {showSidebar && (
        <div
          style={{
            flex: "1 1 300px",
            maxWidth: "350px",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            margin: "0 auto",
          }}
        >
          <div className="card" style={{ padding: "25px 20px", textAlign: "center", position: "relative", overflow: "hidden" }}>
            <SkeletonBlock
              width="100%"
              height="60px"
              borderRadius="0"
              style={{ position: "absolute", top: 0, left: 0 }}
            />
            <SkeletonBlock
              width="80px"
              height="80px"
              borderRadius="50%"
              style={{ margin: "20px auto 12px", position: "relative", zIndex: 2 }}
            />
            <SkeletonBlock width="58%" height="18px" style={{ margin: "0 auto 8px" }} />
            <SkeletonBlock width="82%" height="13px" style={{ margin: "0 auto 16px" }} />
            <SkeletonBlock width="100%" height="36px" borderRadius="12px" />
          </div>

          <div className="card" style={{ padding: "20px" }}>
            <SkeletonBlock width="48%" height="16px" style={{ marginBottom: 16 }} />
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <SkeletonBlock width="78%" height="18px" />
              <SkeletonBlock width="66%" height="18px" />
              <SkeletonBlock width="74%" height="18px" />
            </div>
          </div>

          <div className="card" style={{ padding: "20px" }}>
            <SkeletonBlock width="52%" height="16px" style={{ marginBottom: 16 }} />
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {[1, 2, 3].map((i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <SkeletonBlock width="38px" height="38px" borderRadius="50%" style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <SkeletonBlock width="70%" height="14px" style={{ marginBottom: 6 }} />
                    <SkeletonBlock width="45%" height="11px" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  </div>
);

/**
 * Alumni Directory grid skeleton matching AlumniList cards.
 */
export const AlumniDirectorySkeleton = ({ count = 6 }) => (
  <div className="grid-3" role="status" aria-busy="true" aria-label="Loading alumni directory">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="card"
        style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: "172px" }}
      >
        <div>
          <SkeletonBlock width="68%" height="19px" style={{ marginBottom: 10 }} />
          <SkeletonBlock width="90%" height="13px" style={{ marginBottom: 6 }} />
          <SkeletonBlock width="64%" height="13px" style={{ marginBottom: 12 }} />
          <SkeletonBlock width="78px" height="22px" borderRadius="6px" />
        </div>
        <SkeletonBlock width="100%" height="44px" borderRadius="14px" style={{ marginTop: 15 }} />
      </div>
    ))}
  </div>
);

/**
 * Messages Inbox list & active chat bubbles skeleton.
 */
export const MessagesSkeleton = ({ variant = "inbox" }) => {
  if (variant === "chat") {
    const bubbles = [
      { mine: false, width: "62%", height: "54px" },
      { mine: true, width: "54%", height: "48px" },
      { mine: false, width: "70%", height: "66px" },
      { mine: true, width: "44%", height: "46px" },
      { mine: false, width: "58%", height: "52px" },
    ];
    return (
      <div
        style={{ display: "flex", flexDirection: "column", gap: "12px", width: "100%" }}
        role="status"
        aria-busy="true"
        aria-label="Loading conversation"
      >
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>
          <SkeletonBlock width="84px" height="22px" borderRadius="999px" />
        </div>
        {bubbles.map((b, idx) => (
          <div
            key={idx}
            style={{
              display: "flex",
              justifyContent: b.mine ? "flex-end" : "flex-start",
            }}
          >
            <SkeletonBlock
              width={b.width}
              height={b.height}
              borderRadius={b.mine ? "16px 16px 4px 16px" : "16px 16px 16px 4px"}
              className={b.mine ? "skeleton-emerald" : ""}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: "10px" }}
      role="status"
      aria-busy="true"
      aria-label="Loading messages inbox"
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <div
          key={idx}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "15px",
            padding: "15px",
            border: "1px solid var(--border-color)",
            borderRadius: "12px",
          }}
        >
          <SkeletonBlock width="45px" height="45px" borderRadius="50%" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <SkeletonBlock width="42%" height="15px" style={{ marginBottom: 8 }} />
            <SkeletonBlock width="58%" height="12px" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * My Network / Connections & Pending Request cards skeleton.
 */
export const ConnectionsSkeleton = ({ count = 6 }) => (
  <div className="page-container" role="status" aria-busy="true" aria-label="Loading network connections">
    <SkeletonBlock width="180px" height="32px" style={{ marginBottom: 18 }} />
    <div
      style={{
        display: "flex",
        gap: 20,
        marginBottom: 20,
        paddingBottom: 12,
        borderBottom: "2px solid var(--border-color)",
      }}
    >
      <SkeletonBlock width="128px" height="22px" borderRadius="8px" />
      <SkeletonBlock width="108px" height="22px" borderRadius="8px" />
    </div>
    <div className="grid-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card">
          <SkeletonBlock width="64%" height="18px" style={{ marginBottom: 10 }} />
          <SkeletonBlock width="84%" height="13px" style={{ marginBottom: 8 }} />
          <SkeletonBlock width="38%" height="12px" style={{ marginBottom: 16 }} />
          <div style={{ display: "flex", gap: 8 }}>
            <SkeletonBlock width="50%" height="36px" borderRadius="12px" />
            <SkeletonBlock width="50%" height="36px" borderRadius="12px" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * Dashboard skeleton matching stats cards, batchmates list, and recent opportunities.
 */
export const DashboardSkeleton = () => (
  <div
    className="page-container"
    style={{ maxWidth: "1000px" }}
    role="status"
    aria-busy="true"
    aria-label="Loading dashboard"
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        marginBottom: "20px",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <div>
        <SkeletonBlock width="170px" height="30px" style={{ marginBottom: 8 }} />
        <SkeletonBlock width="240px" height="15px" />
      </div>
      <SkeletonBlock width="124px" height="40px" borderRadius="14px" />
    </div>

    <div className="grid-3" style={{ marginBottom: 30 }}>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="card"
          style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: 0 }}
        >
          <SkeletonBlock width="55px" height="55px" borderRadius="12px" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <SkeletonBlock width="65%" height="12px" style={{ marginBottom: 8 }} />
            <SkeletonBlock width="45%" height="26px" />
          </div>
        </div>
      ))}
    </div>

    <div className="grid-2" style={{ gap: "30px" }}>
      {[1, 2].map((col) => (
        <div key={col}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "15px" }}>
            <SkeletonBlock width="140px" height="20px" />
            <SkeletonBlock width="110px" height="14px" />
          </div>
          <div className="card" style={{ padding: 0 }}>
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                style={{
                  padding: "15px 20px",
                  borderBottom: row < 3 ? "1px solid var(--border-color)" : "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <SkeletonBlock width="40px" height="40px" borderRadius="50%" style={{ flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <SkeletonBlock width="55%" height="15px" style={{ marginBottom: 6 }} />
                  <SkeletonBlock width="72%" height="12px" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * Job Board skeleton matching JobsPage cards.
 */
export const JobsSkeleton = ({ count = 4 }) => (
  <div className="page-container" role="status" aria-busy="true" aria-label="Loading job board">
    <div className="jobs-page-header">
      <div>
        <SkeletonBlock width="150px" height="30px" style={{ marginBottom: 8 }} />
        <SkeletonBlock width="240px" height="14px" />
      </div>
      <SkeletonBlock width="116px" height="44px" borderRadius="14px" />
    </div>
    <div className="jobs-list">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card job-card">
          <div className="job-card-header">
            <div style={{ flex: 1 }}>
              <SkeletonBlock width="56%" height="19px" style={{ marginBottom: 8 }} />
              <SkeletonBlock width="34%" height="14px" />
            </div>
            <SkeletonBlock width="76px" height="24px" borderRadius="14px" />
          </div>
          <div className="job-card-pills">
            <SkeletonBlock width="96px" height="28px" borderRadius="14px" />
            <SkeletonBlock width="84px" height="28px" borderRadius="14px" />
            <SkeletonBlock width="92px" height="28px" borderRadius="14px" />
          </div>
          <div className="job-card-actions">
            <SkeletonBlock width="140px" height="44px" borderRadius="14px" />
            <SkeletonBlock width="108px" height="44px" borderRadius="14px" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * Alumni profile page skeleton matching AlumniProfile header & post list.
 */
export const ProfileSkeleton = () => (
  <div
    className="page-container"
    style={{ maxWidth: 800 }}
    role="status"
    aria-busy="true"
    aria-label="Loading profile"
  >
    <div className="card">
      <SkeletonBlock width="48%" height="26px" style={{ marginBottom: 10 }} />
      <SkeletonBlock width="62%" height="18px" style={{ marginBottom: 16 }} />
      <SkeletonBlock width="180px" height="28px" borderRadius="20px" style={{ marginBottom: 20 }} />
      <div
        style={{
          paddingTop: 20,
          borderTop: "1px solid var(--border-color)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "14px",
        }}
      >
        {[1, 2, 3, 4].map((i) => (
          <SkeletonBlock key={i} width="82%" height="16px" />
        ))}
      </div>
    </div>
    <FeedSkeleton showSidebar={false} postCount={2} />
  </div>
);
