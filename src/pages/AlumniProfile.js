// src/pages/AlumniProfile.js
import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import { PostItem } from "../components/PostItem";
import { Avatar, IconArrowLeft, IconMessage, IconSparkles, IconSend } from "../components/Icons";
import { draftIcebreakerMessage, getProfileMatchSummary } from "../utils/connectAi";

const ConnectButton = ({ userId }) => {
  const { user } = useAuth();
  const [status, setStatus] = useState("not_connected");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkConnectionStatus = async () => {
      try {
        const res = await axios.get(`/api/connections/check/${userId}`);
        setStatus(res.data.status);
      } catch (err) {
      } finally {
        setLoading(false);
      }
    };
    checkConnectionStatus();
  }, [userId]);

  const handleConnect = async () => {
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Guest accounts cannot send connection requests.");
      return;
    }
    try {
      setLoading(true);
      await axios.post(`/api/connections/${userId}/request`);
      setStatus("pending");
      toast.success("Connection request sent!");
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error(err.response.data.message);
      } else {
        toast.error("Failed to send connection request");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async () => {
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Guest accounts cannot modify connections.");
      return;
    }
    if (window.confirm("Are you sure you want to remove this connection?")) {
      try {
        setLoading(true);
        await axios.delete(`/api/connections/${userId}`);
        setStatus("not_connected");
        toast.success("Connection removed");
      } catch (err) {
        toast.error("Failed to remove connection");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleMessage = () => {
    navigate(`/messages?userId=${userId}`);
  };

  if (loading) return <button className="btn-primary" disabled>Checking...</button>;
  if (status === "accepted") {
    return (
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn-primary" onClick={handleMessage}>
          <IconMessage size={14} /> Message
        </button>
        <button className="btn-danger" onClick={handleRemove}>Disconnect</button>
      </div>
    );
  }
  if (status === "pending") {
    return <button className="btn-cancel" onClick={handleRemove}>Cancel Request</button>;
  }
  return <button className="btn-primary" onClick={handleConnect}>Connect</button>;
};

const AlumniProfile = () => {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [icebreaker, setIcebreaker] = useState("");
  const [drafting, setDrafting] = useState(false);

  const fetchUserPosts = useCallback(async () => {
    try {
      const res = await axios.get(`/api/users/${id}/posts`);
      setUserPosts(res.data.posts || []);
    } catch (err) {
      console.error("Failed to load user posts");
    } finally {
      setPostsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const fetchUser = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get(`/api/users/${id}`);
        setProfileUser(res.data.user);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load user profile");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
    fetchUserPosts();
  }, [id, fetchUserPosts]);

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Delete post?")) return;
    try {
      await axios.delete(`/api/posts/${postId}`);
      toast.success("Deleted");
      fetchUserPosts();
    } catch (err) {
      toast.error("Failed to delete");
    }
  };

  const handleIcebreaker = async () => {
    setDrafting(true);
    const msg = await draftIcebreakerMessage(profileUser, currentUser);
    setIcebreaker(msg);
    setDrafting(false);
    toast.success("AI Icebreaker drafted!");
  };

  if (loading) return <PageSkeleton />;
  if (error || !profileUser) {
    return (
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <div className="card" style={{ textAlign: "center", padding: 36 }}>
          <h2 style={{ marginTop: 0 }}>User Not Found</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>
            {error || "This user profile could not be found."}
          </p>
          <Link to="/alumni" className="btn-primary">Back to Alumni List</Link>
        </div>
      </div>
    );
  }

  const matchSummary = getProfileMatchSummary(profileUser, currentUser);

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <Link to="/alumni" className="btn-ghost" style={{ marginBottom: 10 }}>
        <IconArrowLeft size={15} /> Back to Directory
      </Link>

      <div className="card" style={{ padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Avatar firstName={profileUser.first_name} lastName={profileUser.last_name} size={62} seed={profileUser.id} />
            <div>
              <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                {profileUser.first_name} {profileUser.last_name}
                {profileUser.role === "admin" && <span className="admin-badge">ADMIN</span>}
              </h2>
              <p style={{ color: "var(--text-muted)", fontSize: 14.5, margin: "4px 0 8px" }}>
                {profileUser.headline || "Alumni"}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {profileUser.open_to && <span className="badge badge-indigo">Open To: {profileUser.open_to}</span>}
                {matchSummary && <span className="badge badge-emerald">✨ {matchSummary}</span>}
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

        <div
          style={{
            marginTop: 16,
            paddingTop: 16,
            borderTop: "1px solid var(--border-color)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            fontSize: 13.5,
          }}
        >
          <div><strong>Batch:</strong> {profileUser.passout_year || "N/A"}</div>
          {profileUser.student_id && <div><strong>Student ID:</strong> {profileUser.student_id}</div>}
          {profileUser.branch && <div><strong>Branch:</strong> {profileUser.branch}</div>}
          <div><strong>College:</strong> {profileUser.college_name || "Chaibasa Engineering College"}</div>
          {profileUser.email && (
            <div>
              <strong>Email:</strong>{" "}
              <a href={`mailto:${profileUser.email}`}>{profileUser.email}</a>
            </div>
          )}
          {profileUser.mobile_no && <div><strong>Mobile:</strong> {profileUser.mobile_no}</div>}
          {profileUser.company && <div><strong>Company:</strong> {profileUser.company}</div>}
          {profileUser.location && <div><strong>Location:</strong> {profileUser.location}</div>}
        </div>

        {profileUser.bio && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border-color)" }}>
            <h4 style={{ margin: "0 0 6px" }}>About</h4>
            <p style={{ margin: 0, lineHeight: 1.6, whiteSpace: "pre-wrap", fontSize: 14, color: "var(--text-secondary)" }}>
              {profileUser.bio}
            </p>
          </div>
        )}

        {currentUser && String(currentUser.id) !== String(id) && (
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--border-color)", display: "flex", gap: 8, flexWrap: "wrap" }}>
            <ConnectButton userId={id} />
            <button type="button" onClick={handleIcebreaker} disabled={drafting} className="btn-ai">
              <IconSparkles size={14} /> {drafting ? "Drafting..." : "AI Icebreaker"}
            </button>
          </div>
        )}

        {icebreaker && (
          <div className="surface-subtle fade-in-up" style={{ marginTop: 14, padding: 14, borderColor: "var(--primary-border)" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", marginBottom: 6 }}>
              AI Icebreaker Draft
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
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(icebreaker);
                  toast.success("Copied!");
                }}
                className="btn-secondary"
              >
                Copy
              </button>
              <button
                type="button"
                onClick={() => navigate(`/messages?userId=${id}&draft=${encodeURIComponent(icebreaker)}`)}
                className="btn-primary"
              >
                <IconSend size={13} /> Open in Messages
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 20 }}>
        <h3 style={{ marginBottom: 12, fontSize: 16 }}>Recent Posts by {profileUser.first_name}</h3>
        {postsLoading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading posts...</p>
        ) : userPosts.length === 0 ? (
          <div className="card" style={{ textAlign: "center", color: "var(--text-muted)" }}>
            This user hasn't posted anything yet.
          </div>
        ) : (
          userPosts.map((post) => (
            <PostItem key={post.id} post={post} user={currentUser} onDelete={handleDeletePost} />
          ))
        )}
      </div>
    </div>
  );
};

export default AlumniProfile;
