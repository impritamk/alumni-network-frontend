// src/components/PostItem.js
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Microlink from "@microlink/react";
import {
  Avatar,
  IconHeart,
  IconMessage,
  IconRepeat,
  IconBookmark,
  IconShare,
  IconTrash,
  IconCheckVerified,
  IconSparkles,
} from "./Icons";
import {
  togglePostLike,
  togglePostBookmark,
  togglePostRepost,
  addPostComment,
  deletePostComment,
} from "../services/dataService";

const formatRelativeTime = (iso) => {
  const diff = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
};

const CATEGORY_CLASS = {
  "Hiring & Referrals": "badge-emerald",
  "Tech & Startups": "badge-indigo",
  "Campus News": "badge-amber",
  Mentorship: "badge-neutral",
};

export const PostItem = ({ post, user, onDelete, onPostUpdated, isSingleView = false }) => {
  const [currentPost, setCurrentPost] = useState(post);
  const [showComments, setShowComments] = useState(isSingleView);
  const [commentText, setCommentText] = useState("");
  const [replyTargetId, setReplyTargetId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [likeAnimating, setLikeAnimating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setCurrentPost(post);
  }, [post]);

  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const urls = (currentPost.content || "").match(urlRegex);
  const firstUrl = urls ? urls[0] : null;

  const getYouTubeId = (url) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };
  const ytId = firstUrl ? getYouTubeId(firstUrl) : null;

  const syncUpdated = (updated) => {
    if (!updated) return;
    setCurrentPost(updated);
    if (onPostUpdated) onPostUpdated(updated);
  };

  const handleLike = async () => {
    setLikeAnimating(true);
    setTimeout(() => setLikeAnimating(false), 320);
    const updated = await togglePostLike(currentPost.id);
    syncUpdated(updated);
  };

  const handleRepost = () => {
    const updated = togglePostRepost(currentPost.id);
    syncUpdated(updated);
    toast.success(updated?.user_reposted ? "Reposted to your network" : "Repost removed");
  };

  const handleBookmark = () => {
    const updated = togglePostBookmark(currentPost.id);
    syncUpdated(updated);
    toast.success(updated?.user_bookmarked ? "Saved to Bookmarks" : "Removed from Bookmarks");
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const updated = await addPostComment(currentPost.id, commentText.trim(), user, null);
    syncUpdated(updated);
    setCommentText("");
    setShowComments(true);
  };

  const handleReplySubmit = async (e, parentCommentId) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const updated = await addPostComment(currentPost.id, replyText.trim(), user, parentCommentId);
    syncUpdated(updated);
    setReplyText("");
    setReplyTargetId(null);
  };

  const handleDeleteComment = async (commentId, parentCommentId = null) => {
    const updated = await deletePostComment(currentPost.id, commentId, parentCommentId);
    syncUpdated(updated);
    toast.success("Comment deleted");
  };

  const handleShare = () => {
    const link = `${window.location.origin}/post/${currentPost.id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link).catch(() => {});
    }
    toast.success("Post link copied!");
  };

  const totalComments = (currentPost.comments || []).reduce(
    (sum, c) => sum + 1 + (c.replies?.length || 0),
    0
  );

  return (
    <article
      className="card card-interactive fade-in-up"
      onClick={() => {
        if (!isSingleView) navigate(`/post/${currentPost.id}`);
      }}
      style={{ cursor: !isSingleView ? "pointer" : "default", padding: "16px 18px" }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/alumni/${currentPost.user_id}`);
          }}
          style={{ display: "flex", alignItems: "flex-start", gap: 11, cursor: "pointer", minWidth: 0 }}
        >
          <Avatar
            firstName={currentPost.first_name}
            lastName={currentPost.last_name}
            size={40}
            seed={currentPost.user_id}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontWeight: 700, fontSize: 14.5, color: "var(--text-main)" }}>
                {currentPost.first_name} {currentPost.last_name}
              </span>
              {(currentPost.verified !== false) && <IconCheckVerified size={14} />}
              {currentPost.role === "admin" && <span className="admin-badge">ADMIN</span>}
              {currentPost.passout_year && (
                <span style={{ fontSize: 11.5, color: "var(--text-muted)", fontWeight: 500 }}>
                  • '{String(currentPost.passout_year).slice(-2)}
                </span>
              )}
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                • {formatRelativeTime(currentPost.created_at)}
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 1 }}>
              {currentPost.headline || "Chaibasa Engineering College"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
          {currentPost.category && (
            <span className={`badge ${CATEGORY_CLASS[currentPost.category] || "badge-neutral"}`}>
              {currentPost.category}
            </span>
          )}
          {currentPost.ai_generated && (
            <span className="badge badge-indigo" title="Generated by ConnectAI Live Engine">
              <IconSparkles size={11} /> AI
            </span>
          )}
          {(user?.role === "admin" || String(user?.id) === String(currentPost.user_id)) && (
            <button
              onClick={() => onDelete(currentPost.id)}
              className="btn-ghost"
              style={{ color: "var(--danger)", padding: 6 }}
              title="Delete post"
            >
              <IconTrash />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div
        style={{
          margin: "12px 0 14px",
          whiteSpace: "pre-wrap",
          lineHeight: 1.58,
          fontSize: 14.5,
          color: "var(--text-main)",
        }}
      >
        {currentPost.content}
      </div>

      {/* Rich Media Preview */}
      {firstUrl && ytId ? (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            marginBottom: 14,
            borderRadius: 10,
            overflow: "hidden",
            position: "relative",
            paddingTop: "56.25%",
            border: "1px solid var(--border-color)",
          }}
        >
          <iframe
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
            src={`https://www.youtube.com/embed/${ytId}`}
            title="YouTube video player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : firstUrl ? (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ marginBottom: 14, overflow: "hidden", borderRadius: 10, border: "1px solid var(--border-color)" }}
        >
          <Microlink url={firstUrl} style={{ width: "100%", border: "none" }} size="large" />
        </div>
      ) : null}

      {/* Action Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid var(--border-color)",
          paddingTop: 10,
          gap: 6,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
          <button
            onClick={handleLike}
            className="btn-ghost"
            style={{
              color: currentPost.user_liked ? "#E11D48" : "var(--text-muted)",
              fontWeight: currentPost.user_liked ? 600 : 500,
            }}
          >
            <span className={likeAnimating ? "animate-like" : ""} style={{ display: "inline-flex" }}>
              <IconHeart size={16} filled={Boolean(currentPost.user_liked)} />
            </span>
            <span>{currentPost.like_count || 0}</span>
          </button>

          <button
            onClick={() => setShowComments((s) => !s)}
            className="btn-ghost"
            style={{ color: showComments ? "var(--primary)" : "var(--text-muted)" }}
          >
            <IconMessage size={16} />
            <span>{totalComments}</span>
          </button>

          <button
            onClick={handleRepost}
            className="btn-ghost"
            style={{
              color: currentPost.user_reposted ? "var(--emerald)" : "var(--text-muted)",
              fontWeight: currentPost.user_reposted ? 600 : 500,
            }}
          >
            <IconRepeat size={16} />
            <span>{currentPost.repost_count || 0}</span>
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
          <button
            onClick={handleBookmark}
            className="btn-ghost"
            style={{ color: currentPost.user_bookmarked ? "var(--primary)" : "var(--text-muted)" }}
            title="Bookmark post"
          >
            <IconBookmark size={16} filled={Boolean(currentPost.user_bookmarked)} />
          </button>
          <button onClick={handleShare} className="btn-ghost" title="Copy link">
            <IconShare size={16} />
          </button>
        </div>
      </div>

      {/* Nested Comments Thread */}
      {showComments && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: "1px solid var(--border-color)",
          }}
        >
          <form onSubmit={handleComment} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <input
              type="text"
              className="input-box"
              placeholder="Write a thoughtful reply..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              style={{ margin: 0, flex: 1, padding: "8px 12px" }}
            />
            <button type="submit" className="btn-primary" disabled={!commentText.trim()}>
              Reply
            </button>
          </form>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(currentPost.comments || []).length > 0 ? (
              currentPost.comments.map((c) => (
                <div key={c.id} className="surface-subtle" style={{ padding: "10px 12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div
                      onClick={() => navigate(`/alumni/${c.user_id}`)}
                      style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer" }}
                    >
                      <Avatar firstName={c.first_name} lastName={c.last_name} size={24} seed={c.user_id} />
                      <strong style={{ fontSize: 12.5 }}>
                        {c.first_name} {c.last_name}
                      </strong>
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {formatRelativeTime(c.created_at)}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTargetId(replyTargetId === c.id ? null : c.id);
                          setReplyText("");
                        }}
                        className="btn-ghost"
                        style={{ padding: "2px 6px", fontSize: 11.5 }}
                      >
                        Reply
                      </button>
                      {(user?.role === "admin" || String(user?.id) === String(c.user_id)) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          className="btn-ghost"
                          style={{ padding: "2px 6px", color: "var(--danger)" }}
                        >
                          <IconTrash size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <p style={{ margin: "6px 0 0 31px", fontSize: 13.5, lineHeight: 1.45 }}>{c.content}</p>

                  {/* Nested Replies */}
                  {c.replies && c.replies.length > 0 && (
                    <div
                      style={{
                        marginLeft: 28,
                        marginTop: 8,
                        paddingLeft: 12,
                        borderLeft: "2px solid var(--border-strong)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      {c.replies.map((r) => (
                        <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <strong style={{ fontSize: 12 }}>{r.first_name} {r.last_name}</strong>
                              <span style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
                                {formatRelativeTime(r.created_at)}
                              </span>
                            </div>
                            <p style={{ margin: "3px 0 0", fontSize: 13, lineHeight: 1.4 }}>{r.content}</p>
                          </div>
                          {(user?.role === "admin" || String(user?.id) === String(r.user_id)) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(r.id, c.id)}
                              className="btn-ghost"
                              style={{ padding: 2, color: "var(--danger)", alignSelf: "flex-start" }}
                            >
                              <IconTrash size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Reply Box */}
                  {replyTargetId === c.id && (
                    <form
                      onSubmit={(e) => handleReplySubmit(e, c.id)}
                      style={{ display: "flex", gap: 6, marginTop: 8, marginLeft: 28 }}
                    >
                      <input
                        type="text"
                        className="input-box"
                        placeholder={`Reply to ${c.first_name}...`}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        style={{ margin: 0, flex: 1, padding: "6px 10px", fontSize: 12.5 }}
                        autoFocus
                      />
                      <button type="submit" className="btn-primary" style={{ padding: "6px 12px", fontSize: 12 }}>
                        Send
                      </button>
                    </form>
                  )}
                </div>
              ))
            ) : (
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)", textAlign: "center", padding: "6px 0" }}>
                No replies yet — start the conversation.
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  );
};
