// src/pages/AlumniProfile.js
import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import { PostItem } from "../components/PostItem";
import {
  Avatar,
  IconCheckVerified,
  IconSparkles,
  IconMessage,
  IconMapPin,
  IconArrowLeft,
  IconSend,
} from "../components/Icons";
import {
  getAlumniById,
  getPosts,
  deletePostById,
  getConnectionStatusForUser,
  sendConnectionRequest,
  acceptIncomingRequest,
  removeOrCancelConnection,
  openOrCreateThread,
  sendThreadMessage,
} from "../services/dataService";
import { generateIcebreaker } from "../services/aiEngine";

const AlumniProfile = () => {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connStatus, setConnStatus] = useState("not_connected");
  const [icebreaker, setIcebreaker] = useState("");
  const [drafting, setDrafting] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    const [found, allPosts] = await Promise.all([
      getAlumniById(id, currentUser),
      getPosts(),
    ]);
    setProfileUser(found);
    setUserPosts(allPosts.filter((p) => String(p.user_id) === String(id)));
    setConnStatus(getConnectionStatusForUser(id));
    setLoading(false);
  }, [id, currentUser]);

  useEffect(() => {
    loadProfile();
    const handler = () => setConnStatus(getConnectionStatusForUser(id));
    window.addEventListener("ca:data-updated", handler);
    return () => window.removeEventListener("ca:data-updated", handler);
  }, [loadProfile, id]);

  const handleConnectToggle = () => {
    if (connStatus === "not_connected") {
      sendConnectionRequest(id);
      toast.success("Connection request sent!");
    } else if (connStatus === "incoming") {
      acceptIncomingRequest(id);
      toast.success("Connection accepted!");
    } else {
      removeOrCancelConnection(id);
      toast.success(connStatus === "pending" ? "Request cancelled" : "Connection removed");
    }
    setConnStatus(getConnectionStatusForUser(id));
  };

  const handleDraftIcebreaker = async () => {
    setDrafting(true);
    const msg = await generateIcebreaker(profileUser, currentUser);
    setIcebreaker(msg);
    setDrafting(false);
    toast.success("AI Icebreaker ready!");
  };

  const handleSendIcebreaker = () => {
    if (!icebreaker.trim()) return;
    openOrCreateThread(id);
    sendThreadMessage(id, icebreaker.trim(), currentUser?.id);
    toast.success(`Sent DM to ${profileUser.first_name}!`);
    navigate(`/messages?userId=${id}`);
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Delete this post?")) return;
    await deletePostById(postId);
    setUserPosts((prev) => prev.filter((p) => String(p.id) !== String(postId)));
    toast.success("Post deleted");
  };

  if (loading) return <PageSkeleton />;

  if (!profileUser) {
    return (
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <div className="card" style={{ textAlign: "center", padding: 36 }}>
          <h2 style={{ marginTop: 0 }}>Alumni Profile Not Found</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>
            This profile may have been removed or is unavailable.
          </p>
          <Link to="/alumni" className="btn-primary">Back to Directory</Link>
        </div>
      </div>
    );
  }

  const isMe = String(currentUser?.id) === String(profileUser.id);

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <button onClick={() => navigate(-1)} className="btn-ghost" style={{ marginBottom: 10 }}>
        <IconArrowLeft size={15} /> Back
      </button>

      {/* Portfolio Header Card */}
      <div className="card" style={{ padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Avatar firstName={profileUser.first_name} lastName={profileUser.last_name} size={68} seed={profileUser.id} />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                <h1 style={{ margin: 0, fontSize: 22 }}>
                  {profileUser.first_name} {profileUser.last_name}
                </h1>
                <IconCheckVerified size={18} />
                {profileUser.role === "admin" && <span className="admin-badge">ADMIN</span>}
              </div>
              <p style={{ margin: "4px 0 8px", fontSize: 14.5, color: "var(--text-secondary)" }}>
                {profileUser.headline || "Chaibasa Engineering College Alumnus"}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                <span className="badge badge-neutral">Batch {profileUser.passout_year || "2022"}</span>
                {profileUser.branch && <span className="badge badge-neutral">{profileUser.branch}</span>}
                {profileUser.company && <span className="badge badge-indigo">{profileUser.company}</span>}
                {profileUser.location && (
                  <span className="badge badge-neutral">
                    <IconMapPin size={11} /> {profileUser.location}
                  </span>
                )}
                {profileUser.open_to && (
                  <span className="badge badge-emerald">{profileUser.open_to}</span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            {profileUser.linkedin_url && (
              <a href={profileUser.linkedin_url} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                LinkedIn
              </a>
            )}
            {profileUser.github_url && (
              <a href={profileUser.github_url} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                GitHub
              </a>
            )}
          </div>
        </div>

        {profileUser.bio && (
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--border-color)" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>ABOUT</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--text-secondary)", whiteSpace: "pre-wrap" }}>
              {profileUser.bio}
            </p>
          </div>
        )}

        {profileUser.skills && profileUser.skills.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", marginBottom: 8 }}>SKILLS</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {profileUser.skills.map((s) => (
                <span key={s} className="badge badge-neutral">{s}</span>
              ))}
            </div>
          </div>
        )}

        {!isMe ? (
          <div style={{ display: "flex", gap: 8, marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--border-color)", flexWrap: "wrap" }}>
            <button
              onClick={handleConnectToggle}
              className={connStatus === "not_connected" || connStatus === "incoming" ? "btn-primary" : "btn-cancel"}
            >
              {connStatus === "accepted"
                ? "✓ Connected"
                : connStatus === "pending"
                ? "Pending (Cancel)"
                : connStatus === "incoming"
                ? "Accept Request"
                : "Connect"}
            </button>
            <button onClick={() => navigate(`/messages?userId=${id}`)} className="btn-secondary">
              <IconMessage size={15} /> Message
            </button>
            <button onClick={handleDraftIcebreaker} disabled={drafting} className="btn-ai">
              <IconSparkles size={14} /> {drafting ? "Drafting..." : "AI Icebreaker"}
            </button>
          </div>
        ) : (
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--border-color)" }}>
            <Link to="/profile/edit" className="btn-primary">Edit My Portfolio Card</Link>
          </div>
        )}

        {icebreaker && (
          <div className="surface-subtle fade-in-up" style={{ marginTop: 14, padding: 14, borderColor: "var(--primary-border)" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", marginBottom: 6 }}>
              AI-Crafted Icebreaker for {profileUser.first_name}
            </div>
            <textarea
              className="input-box"
              rows={3}
              value={icebreaker}
              onChange={(e) => setIcebreaker(e.target.value)}
              style={{ marginBottom: 8 }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(icebreaker);
                  toast.success("Copied!");
                }}
                className="btn-secondary"
              >
                Copy
              </button>
              <button onClick={handleSendIcebreaker} className="btn-primary">
                <IconSend size={13} /> Send in Messages
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Activity History */}
      <div style={{ marginTop: 18 }}>
        <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>
          Activity by {profileUser.first_name} ({userPosts.length})
        </h3>
        {userPosts.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 28, color: "var(--text-muted)" }}>
            No posts published yet.
          </div>
        ) : (
          userPosts.map((post) => (
            <PostItem
              key={post.id}
              post={post}
              user={currentUser}
              onDelete={handleDeletePost}
              onPostUpdated={(u) => setUserPosts((prev) => prev.map((p) => (p.id === u.id ? u : p)))}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default AlumniProfile;
