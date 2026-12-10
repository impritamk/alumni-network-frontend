// src/pages/FeedPage.js
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import { PostItem } from "../components/PostItem";
import { Avatar, IconSparkles, IconRefresh, IconPlus, IconX, IconBookmark } from "../components/Icons";
import { polishPostWithAI } from "../services/aiEngine";
import {
  getPosts,
  createPost,
  injectAIPost,
  deletePostById,
} from "../services/dataService";

const CATEGORIES = [
  "All",
  "Hiring & Referrals",
  "Tech & Startups",
  "Campus News",
  "Mentorship",
  "Bookmarked",
];

const CreatePostModal = ({ onClose, onSuccess }) => {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Tech & Startups");
  const [isReferral, setIsReferral] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handlePolish = async () => {
    if (!content.trim()) {
      toast.error("Write a rough thought or role note first!");
      return;
    }
    setPolishing(true);
    try {
      const polished = await polishPostWithAI(content, isReferral ? "referral" : "engaging");
      setContent(polished);
      toast.success("Polished with ConnectAI!");
    } finally {
      setPolishing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      await createPost(
        {
          content: content.trim(),
          category: isReferral ? "Hiring & Referrals" : category,
          isReferral,
        },
        user
      );
      toast.success("Published to feed!");
      onSuccess();
    } catch {
      toast.error("Failed to publish post");
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid var(--border-color)" }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Create Post</h3>
          <button onClick={onClose} className="btn-ghost" aria-label="Close"><IconX /></button>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar firstName={user?.first_name} lastName={user?.last_name} size={38} seed={user?.id} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{user?.first_name} {user?.last_name}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{user?.headline || "Chaibasa Engineering College"}</div>
            </div>
          </div>

          <select
            className="input-box"
            value={isReferral ? "Hiring & Referrals" : category}
            onChange={(e) => {
              const val = e.target.value;
              setCategory(val);
              setIsReferral(val === "Hiring & Referrals");
            }}
            style={{ width: "auto", margin: 0, padding: "6px 10px", fontSize: 12.5 }}
          >
            <option value="Tech & Startups">Tech & Startups</option>
            <option value="Hiring & Referrals">Hiring & Referrals</option>
            <option value="Mentorship">Mentorship</option>
            <option value="Campus News">Campus News</option>
          </select>
        </div>

        <form onSubmit={handleSubmit}>
          <textarea
            className="input-box"
            rows={7}
            placeholder="Share a startup milestone, interview breakdown, campus news, or drop a rough referral note and click 'Polish with AI'..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            autoFocus
            style={{ resize: "vertical", fontSize: 14.5, lineHeight: 1.55, marginBottom: 12 }}
          />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={handlePolish}
                disabled={polishing}
                className="btn-ai"
              >
                <IconSparkles size={14} />
                {polishing ? "Polishing..." : "Polish with AI"}
              </button>

              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--text-muted)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={isReferral}
                  onChange={(e) => setIsReferral(e.target.checked)}
                  style={{ accentColor: "var(--primary)" }}
                />
                Job / Referral Tag
              </label>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary" disabled={submitting || !content.trim()}>
                {submitting ? "Publishing..." : "Publish Post"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

const FeedPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortOption, setSortOption] = useState("latest");
  const [showPostModal, setShowPostModal] = useState(false);
  const [refreshingAI, setRefreshingAI] = useState(false);

  const loadFeed = useCallback(async () => {
    try {
      const data = await getPosts();
      setPosts(data);
    } catch {
      toast.error("Failed to load feed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
    const handler = () => loadFeed();
    window.addEventListener("ca:data-updated", handler);
    return () => window.removeEventListener("ca:data-updated", handler);
  }, [loadFeed]);

  // Handle URL triggers from Left Rail (?compose=1) and Right Rail (?category=...)
  useEffect(() => {
    if (searchParams.get("compose") === "1") {
      setShowPostModal(true);
      searchParams.delete("compose");
      setSearchParams(searchParams, { replace: true });
    }
    const cat = searchParams.get("category");
    if (cat && CATEGORIES.includes(cat)) {
      setActiveCategory(cat);
    }
  }, [searchParams, setSearchParams]);

  const handleRefreshWithAI = () => {
    setRefreshingAI(true);
    setTimeout(() => {
      injectAIPost(activeCategory);
      setRefreshingAI(false);
      toast.success("ConnectAI added a fresh community update!");
    }, 350);
  };

  const handleDelete = async (postId) => {
    if (!window.confirm("Delete this post?")) return;
    await deletePostById(postId);
    toast.success("Post deleted");
  };

  const filteredPosts = useMemo(() => {
    let list = [...posts];
    if (activeCategory === "Bookmarked") {
      list = list.filter((p) => p.user_bookmarked);
    } else if (activeCategory !== "All") {
      list = list.filter((p) => p.category === activeCategory);
    }

    if (sortOption === "top") {
      list.sort((a, b) => (parseInt(b.like_count, 10) || 0) - (parseInt(a.like_count, 10) || 0));
    } else {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    return list;
  }, [posts, activeCategory, sortOption]);

  if (loading) return <PageSkeleton />;

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      {showPostModal && (
        <CreatePostModal
          onClose={() => setShowPostModal(false)}
          onSuccess={() => {
            setShowPostModal(false);
            loadFeed();
          }}
        />
      )}

      {/* Top Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Home Feed</h1>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
            Real-time updates, referrals & discussions across Chaibasa Engineering College
          </p>
        </div>

        <button onClick={handleRefreshWithAI} disabled={refreshingAI} className="btn-ai">
          <IconRefresh size={14} spinning={refreshingAI} />
          {refreshingAI ? "Generating..." : "Refresh with AI"}
        </button>
      </div>

      {/* Quick Composer Trigger */}
      <div
        className="card card-interactive"
        onClick={() => setShowPostModal(true)}
        style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer", padding: "12px 16px" }}
      >
        <Avatar firstName={user?.first_name} lastName={user?.last_name} size={38} seed={user?.id} />
        <div
          style={{
            flex: 1,
            background: "var(--bg-color)",
            border: "1px solid var(--border-color)",
            borderRadius: 999,
            padding: "9px 15px",
            fontSize: 13.5,
            color: "var(--text-muted)",
          }}
        >
          Share a referral, project milestone, or ask alumni...
        </div>
        <span className="btn-primary" style={{ padding: "7px 12px", fontSize: 12.5 }}>
          <IconPlus size={14} /> Post
        </span>
      </div>

      {/* Filter Pills + Sort */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <div className="pill-tabs">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`pill-tab ${activeCategory === cat ? "active" : ""}`}
            >
              {cat === "Bookmarked" && <IconBookmark size={12} />}
              {cat}
            </button>
          ))}
        </div>

        <select
          className="input-box"
          value={sortOption}
          onChange={(e) => setSortOption(e.target.value)}
          style={{ width: "auto", margin: 0, padding: "6px 10px", fontSize: 12.5 }}
        >
          <option value="latest">Latest</option>
          <option value="top">Top Liked</option>
        </select>
      </div>

      {/* Feed Stream */}
      <div>
        {filteredPosts.length > 0 ? (
          filteredPosts.map((post) => (
            <PostItem
              key={post.id}
              post={post}
              user={user}
              onDelete={handleDelete}
              onPostUpdated={(updated) =>
                setPosts((prev) => prev.map((p) => (String(p.id) === String(updated.id) ? updated : p)))
              }
            />
          ))
        ) : (
          <div className="card" style={{ textAlign: "center", padding: "36px 20px" }}>
            <IconSparkles size={24} />
            <p style={{ color: "var(--text-muted)", margin: "10px 0 14px", fontSize: 14 }}>
              No posts in <strong>{activeCategory}</strong> yet.
            </p>
            <button onClick={handleRefreshWithAI} className="btn-ai">
              <IconSparkles size={14} /> Generate Post with ConnectAI
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedPage;
