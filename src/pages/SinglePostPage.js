// src/pages/SinglePostPage.js
import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth, PageSkeleton } from "../App";
import { PostItem } from "../components/PostItem";
import { IconArrowLeft } from "../components/Icons";

const SinglePostPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchPost = useCallback(async () => {
    try {
      const res = await axios.get(`/api/posts/${id}`);
      setPost(res.data.post);
    } catch (err) {
      toast.error("Failed to load post");
      navigate("/");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  const handleDelete = async (postId) => {
    if (!window.confirm("Delete post?")) return;
    try {
      await axios.delete(`/api/posts/${postId}`);
      toast.success("Deleted");
      navigate("/");
    } catch (err) {
      toast.error("Failed to delete");
    }
  };

  if (loading) return <PageSkeleton />;
  if (!post) return null;

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <button onClick={() => navigate(-1)} className="btn-ghost" style={{ marginBottom: 12 }}>
        <IconArrowLeft size={16} /> Back
      </button>
      <PostItem post={post} user={user} onDelete={handleDelete} isSingleView={true} />
    </div>
  );
};

export default SinglePostPage;
