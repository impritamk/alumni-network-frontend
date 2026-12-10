// src/components/PostItem.js
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import Microlink from "@microlink/react";
import {
  Avatar,
  IconHeart,
  IconMessage,
  IconBookmark,
  IconShare,
  IconTrash,
} from "./Icons";

const BOOKMARKS_KEY = "ca_saved_post_ids";

const getSavedPostIds = () => {
  try {
    return JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
  } catch {
    return [];
  }
};

export const isPostBookmarked = (postId) => getSavedPostIds().includes(String(postId));

export const PostItem = ({ post, user, onDelete, onBookmarkToggle, isSingleView = false }) => {
  const [currentPost, setCurrentPost] = useState(post);
  const [showComments, setShowComments] = useState(isSingleView);
  const [commentText, setCommentText] = useState("");
  const [isLiking, setIsLiking] = useState(false);
  const [likePop, setLikePop] = useState(false);
  const [bookmarked, setBookmarked] = useState(() => isPostBookmarked(post.id));
  const navigate = useNavigate();

  useEffect(() => {
    setCurrentPost(post);
    setBookmarked(isPostBookmarked(post.id));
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

  const handleLike = async () => {
    if (isLiking) return;
    setIsLiking(true);
    setLikePop(true);
    setTimeout(() => setLikePop(false), 300);

    const wasLiked = currentPost.user_liked;
    setCurrentPost((prev) => ({
      ...prev,
      user_liked: !wasLiked,
      like_count: wasLiked ? Math.max(0, parseInt(prev.like_count || 0, 10) - 1) : parseInt(prev.like_count || 0, 10) + 1,
    }));

    try {
      await axios.post(`/api/posts/${currentPost.id}/like`);
    } catch (err) {
      setCurrentPost(post);
      toast.error(err.response?.data?.message || "Failed to like post");
    } finally {
      setIsLiking(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const res = await axios.post(`/api/posts/${currentPost.id}/comments`, { content: commentText });
      const newComment = {
        id: res.data.comment.id,
        content: res.data.comment.content,
        created_at: res.data.comment.created_at,
        user_id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
      };
      setCurrentPost((prev) => ({
        ...prev,
        comments: [...(prev.comments || []), newComment],
      }));
      setCommentText("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to post comment");
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Delete this comment?")) return;
    setCurrentPost((prev) => ({
      ...prev,
      comments: (prev.comments || []).filter((c) => c.id !== commentId),
    }));

    try {
      await axios.delete(`/api/posts/comments/${commentId}`);
    } catch (err) {
      setCurrentPost(post);
      toast.error(err.response?.data?.message || "Failed to delete comment");
    }
  };

  const handleBookmark = () => {
    const saved = getSavedPostIds();
    const idStr = String(currentPost.id);
    const exists = saved.includes(idStr);
    const next = exists ? saved.filter((x) => x !== idStr) : [...saved, idStr];
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    setBookmarked(!exists);
    toast.success(!exists ? "Saved to Bookmarks" : "Removed from Bookmarks");
    if (onBookmarkToggle) onBookmarkToggle(currentPost.id, !exists);
  };

  const handleShare = () => {
    const link = `${window.location.origin}/post/${currentPost.id}`;
    navigator.clipboard?.writeText(link);
    toast.success("Link copied to clipboard!");
  };

  const handleCardClick = () => {
    if (!isSingleView) navigate(`/post/${currentPost.id}`);
  };

  return (
    <article
      className="card card-interactive fade-in-up"
      onClick={handleCardClick}
      style={{ cursor: !isSingleView ? "pointer" : "default", padding: "16px 18px" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/alumni/${currentPost.user_id}`);
          }}
          style={{ cursor: "pointer", display: "flex", gap: 11, alignItems: "flex-start", minWidth: 0 }}
        >
          <Avatar firstName={currentPost.first_name} lastName={currentPost.last_name} size={40} seed={currentPost.user_id} />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 14.5, color: "var(--text-main)" }}>
                {currentPost.first_name} {currentPost.last_name}
              </strong>
              {currentPost.role === "admin" && <span className="admin-badge">ADMIN</span>}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 1 }}>
              Chaibasa Engineering College • {new Date(currentPost.created_at).toLocaleDateString("en-GB")} at{" "}
              {new Date(currentPost.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </div>
          </div>
        </div>

        {(user?.role === "admin" || String(user?.id) === String(currentPost.user_id)) && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(currentPost.id);
            }}
            className="btn-ghost"
            style={{ color: "var(--danger)", padding: 6 }}
            title="Delete post"
          >
            <IconTrash />
          </button>
        )}
      </div>

      <p style={{ margin: "12px 0 14px", whiteSpace: "pre-wrap", lineHeight: 1.58, fontSize: 14.5 }}>
        {currentPost.content}
      </p>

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
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }}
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
          <Microlink url={firstUrl} style={{ width: "100%", border: "none", borderRadius: 10 }} size="large" />
        </div>
      ) : null}

      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid var(--border-color)",
          paddingTop: 10,
          gap: 8,
        }}
      >
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            onClick={handleLike}
            disabled={isLiking}
            className="btn-ghost"
            style={{
              color: currentPost.user_liked ? "#E11D48" : "var(--text-muted)",
              fontWeight: currentPost.user_liked ? 600 : 500,
            }}
          >
            <span className={likePop ? "animate-like" : ""} style={{ display: "inline-flex" }}>
              <IconHeart size={16} filled={Boolean(currentPost.user_liked)} />
            </span>
            <span>{currentPost.like_count || 0}</span>
          </button>

          <button
            onClick={() => setShowComments(!showComments)}
            className="btn-ghost"
            style={{ color: showComments ? "var(--primary)" : "var(--text-muted)" }}
          >
            <IconMessage size={16} />
            <span>{currentPost.comments?.length || 0}</span>
          </button>
        </div>

        <div style={{ display: "flex", gap: 4 }}>
          <button
            onClick={handleBookmark}
            className="btn-ghost"
            style={{ color: bookmarked ? "var(--primary)" : "var(--text-muted)" }}
            title="Bookmark post"
          >
            <IconBookmark size={16} filled={bookmarked} />
          </button>
          <button onClick={handleShare} className="btn-ghost" title="Copy link">
            <IconShare size={16} />
          </button>
        </div>
      </div>

      {showComments && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border-color)" }}
        >
          <form onSubmit={handleComment} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <input
              type="text"
              className="input-box"
              placeholder="Write a comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              style={{ margin: 0, flex: 1, padding: "8px 12px" }}
            />
            <button type="submit" className="btn-primary" disabled={!commentText.trim()}>
              Post
            </button>
          </form>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {currentPost.comments && currentPost.comments.length > 0 ? (
              currentPost.comments.map((c) => (
                <div
                  key={c.id}
                  className="surface-subtle"
                  style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", gap: 10 }}
                >
                  <div>
                    <strong
                      style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}
                      onClick={() => navigate(`/alumni/${c.user_id}`)}
                    >
                      {c.first_name} {c.last_name} {c.role === "admin" && <span className="admin-badge">ADMIN</span>}
                    </strong>
                    <span style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                      {new Date(c.created_at).toLocaleDateString("en-GB")}
                    </span>
                    <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.45 }}>{c.content}</p>
                  </div>
                  {(user?.role === "admin" || String(user?.id) === String(c.user_id)) && (
                    <button
                      onClick={() => handleDeleteComment(c.id)}
                      className="btn-ghost"
                      style={{ color: "var(--danger)", alignSelf: "flex-start", padding: 4 }}
                    >
                      <IconTrash size={13} />
                    </button>
                  )}
                </div>
              ))
            ) : (
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)" }}>No comments yet.</p>
            )}
          </div>
        </div>
      )}
    </article>
  );
};
