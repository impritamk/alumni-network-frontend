// src/pages/FeedPage.js
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import { PostItem, isPostBookmarked } from "../components/PostItem";
import { Avatar, IconPlus, IconSparkles, IconX, IconBookmark, IconSearch } from "../components/Icons";
import { polishPostDraft } from "../utils/connectAi";

const FILTER_PILLS = ["All", "Hiring & Referrals", "Tech & Careers", "Campus & Network", "Saved"];

const classifyPost = (content = "") => {
  const lower = content.toLowerCase();
  if (/(hiring|referral|opening|intern|job|apply|resume|role|sde|ctc|lpa)/.test(lower)) {
    return "Hiring & Referrals";
  }
  if (/(react|node|python|java|system|interview|dsa|startup|tech|code|github|ai|project)/.test(lower)) {
    return "Tech & Careers";
  }
  return "Campus & Network";
};

const CreatePostModal = ({ onClose, onSuccess }) => {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [polishMode, setPolishMode] = useState("update");
  const [polishing, setPolishing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handlePolish = async () => {
    if (!content.trim()) {
      toast.error("Write a rough draft first before polishing.");
      return;
    }
    setPolishing(true);
    try {
      const polished = await polishPostDraft(content, polishMode);
      if (polished) {
        setContent(polished);
        toast.success("Draft polished with ConnectAI!");
      }
    } finally {
      setPolishing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Please register a full account to post on the feed!");
      return;
    }
    if (!content.trim()) return;

    setSubmitting(true);
    try {
      await axios.post("/api/posts", { content });
      toast.success("Posted successfully!");
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to post");
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid var(--border-color)" }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Create a Post</h3>
          <button onClick={onClose} className="btn-ghost" aria-label="Close"><IconX /></button>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar firstName={user?.first_name} lastName={user?.last_name} size={40} seed={user?.id} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14.5 }}>{user?.first_name} {user?.last_name}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Posting to ConnectAlumni</div>
            </div>
          </div>

          <select
            className="input-box"
            value={polishMode}
            onChange={(e) => setPolishMode(e.target.value)}
            style={{ width: "auto", margin: 0, padding: "6px 10px", fontSize: 12 }}
            title="AI Polish Tone"
          >
            <option value="update">Tone: General Update</option>
            <option value="referral">Tone: Job / Referral</option>
          </select>
        </div>

        <form onSubmit={handleSubmit}>
          <textarea
            className="input-box"
            rows={7}
            placeholder="What do you want to talk about? Write a rough note and click 'Polish with AI' or share a link..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            style={{ resize: "vertical", fontSize: 14.5, lineHeight: 1.55, marginBottom: 12 }}
            autoFocus
          />

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handlePolish}
              disabled={polishing || !content.trim()}
              className="btn-ai"
            >
              <IconSparkles size={14} />
              {polishing ? "Polishing..." : "Polish with AI"}
            </button>

            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary" disabled={submitting || !content.trim()}>
                {submitting ? "Posting..." : "Post"}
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
  const [sortOption, setSortOption] = useState("latest");
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") || "");
  const [showPostModal, setShowPostModal] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [, setBookmarkTick] = useState(0);

  const LIMIT = 10;

  const fetchPosts = useCallback(
    async (pageNum = 1, isNewSort = false) => {
      try {
        if (pageNum === 1 && isNewSort) setLoading(true);
        const res = await axios.get(`/api/posts?sort=${sortOption}&page=${pageNum}&limit=${LIMIT}`);
        const fetched = res.data.posts || [];
        if (pageNum === 1) {
          setPosts(fetched);
        } else {
          setPosts((prev) => [...prev, ...fetched]);
        }
        setHasMore(fetched.length === LIMIT);
      } catch (err) {
        toast.error("Failed to load posts");
      } finally {
        setLoading(false);
      }
    },
    [sortOption]
  );

  useEffect(() => {
    setPage(1);
    fetchPosts(1, true);
  }, [sortOption, fetchPosts]);

  useEffect(() => {
    if (searchParams.get("compose") === "1") {
      setShowPostModal(true);
      searchParams.delete("compose");
      setSearchParams(searchParams, { replace: true });
    }
    const q = searchParams.get("search");
    if (q !== null) setSearchTerm(q);
  }, [searchParams, setSearchParams]);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPosts(nextPage, false);
  };

  const handleDelete = async (postId) => {
    if (!window.confirm("Delete post?")) return;
    try {
      await axios.delete(`/api/posts/${postId}`);
      setPage(1);
      fetchPosts(1, true);
      toast.success("Deleted");
    } catch (err) {
      toast.error("Failed to delete");
    }
  };

  const visiblePosts = useMemo(() => {
    return posts.filter((p) => {
      if (activeFilter === "Saved" && !isPostBookmarked(p.id)) return false;
      if (activeFilter !== "All" && activeFilter !== "Saved" && classifyPost(p.content) !== activeFilter) {
        return false;
      }
      if (searchTerm.trim()) {
        const hay = `${p.content || ""} ${p.first_name || ""} ${p.last_name || ""}`.toLowerCase();
        if (!hay.includes(searchTerm.toLowerCase())) return false;
      }
      return true;
    });
  }, [posts, activeFilter, searchTerm]);

  if (loading) return <PageSkeleton />;

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      {showPostModal && (
        <CreatePostModal
          onClose={() => setShowPostModal(false)}
          onSuccess={() => {
            setShowPostModal(false);
            setPage(1);
            fetchPosts(1, true);
          }}
        />
      )}

      <div style={{ marginBottom: 14 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Welcome back, {user?.first_name || "Alumni"}</h1>
        <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
          Latest discussions, referrals & updates from your community
        </p>
      </div>

      {/* Create Post Trigger */}
      <div
        className="card card-interactive"
        onClick={() => setShowPostModal(true)}
        style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 16px", cursor: "pointer" }}
      >
        <Avatar firstName={user?.first_name} lastName={user?.last_name} size={38} seed={user?.id} />
        <div
          style={{
            flex: 1,
            background: "var(--bg-color)",
            padding: "9px 15px",
            borderRadius: 999,
            color: "var(--text-muted)",
            border: "1px solid var(--border-color)",
            fontSize: 13.5,
          }}
        >
          Start a post or share a referral...
        </div>
        <span className="btn-primary" style={{ padding: "7px 12px", fontSize: 12.5 }}>
          <IconPlus size={14} /> Post
        </span>
      </div>

      {/* Filter Pills + Search + Sort */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div className="pill-tabs">
            {FILTER_PILLS.map((pill) => (
              <button
                key={pill}
                onClick={() => setActiveFilter(pill)}
                className={`pill-tab ${activeFilter === pill ? "active" : ""}`}
              >
                {pill === "Saved" && <IconBookmark size={12} />}
                {pill}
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
            <option value="top">Most Liked</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>

        {searchTerm && (
          <div className="surface-subtle" style={{ padding: "6px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12.5 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <IconSearch size={13} /> Filtering posts by: <strong>{searchTerm}</strong>
            </span>
            <button onClick={() => setSearchTerm("")} className="btn-ghost" style={{ padding: "2px 6px", fontSize: 12 }}>
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Stream */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {visiblePosts.map((post) => (
          <PostItem
            key={post.id}
            post={post}
            user={user}
            onDelete={handleDelete}
            onBookmarkToggle={() => setBookmarkTick((t) => t + 1)}
          />
        ))}
        {visiblePosts.length === 0 && (
          <div className="card" style={{ textAlign: "center", color: "var(--text-muted)", padding: 32 }}>
            {posts.length === 0
              ? "No posts yet. Break the ice!"
              : "No loaded posts match this filter."}
          </div>
        )}
        {hasMore && posts.length > 0 && (
          <button onClick={loadMore} className="btn-secondary" style={{ width: "100%", marginTop: 6, padding: "11px" }}>
            Load More Posts
          </button>
        )}
        {!hasMore && posts.length > 0 && (
          <p style={{ textAlign: "center", color: "var(--text-muted)", marginTop: 14, fontSize: 13 }}>
            You have reached the end of the feed.
          </p>
        )}
      </div>
    </div>
  );
};

export default FeedPage;
