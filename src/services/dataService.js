// src/services/dataService.js
// Persistent Hybrid Data Layer: Uses Backend API when available + seamless rich LocalStorage Engine

import axios from "axios";
import {
  SEED_ALUMNI,
  generateLivePost,
  generateLiveComment,
  generateJobOpportunities,
  generateNewAIEvent,
} from "./aiEngine";

const KEYS = {
  USER: "ca_v2_user",
  POSTS: "ca_v2_posts",
  JOBS: "ca_v2_jobs",
  APPLICATIONS: "ca_v2_applications",
  ALUMNI: "ca_v2_alumni",
  CONNECTIONS: "ca_v2_connections",
  INBOX: "ca_v2_inbox",
  EVENTS: "ca_v2_events",
  DEMO_MODE: "ca_v2_demo_mode",
};

const emitSync = () => {
  window.dispatchEvent(new CustomEvent("ca:data-updated"));
};

const readStore = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeStore = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
  emitSync();
  return value;
};

export const DEMO_USER = {
  id: "demo-user-1",
  email: "rahul.sharma@cec-alumni.in",
  first_name: "Rahul",
  last_name: "Sharma",
  headline: "Final Year CSE • Full-Stack & AI Builder",
  company: "Chaibasa Engineering College",
  location: "Chaibasa, Jharkhand",
  passout_year: 2026,
  college_name: "Chaibasa Engineering College",
  branch: "CSE",
  student_id: "239001001132",
  mobile_no: "+91 98765 43210",
  open_to: "Looking for Opportunities",
  verified: true,
  role: "user",
  skills: ["React", "Node.js", "PostgreSQL", "TypeScript", "System Design"],
  bio: "Building full-stack developer tools and exploring distributed systems. Actively preparing for 2026 SDE roles and connecting with CEC alumni across product teams.",
  linkedin_url: "https://linkedin.com",
  github_url: "https://github.com",
};

// ==========================================
// INITIAL SEEDING (Runs once)
// ==========================================
export const ensureSeedData = () => {
  if (!localStorage.getItem(KEYS.ALUMNI)) {
    writeStore(KEYS.ALUMNI, SEED_ALUMNI);
  }

  if (!localStorage.getItem(KEYS.POSTS)) {
    const initialPosts = [
      {
        id: "post-seed-1",
        user_id: "alum-101",
        first_name: "Aarav",
        last_name: "Mahato",
        headline: "SDE-2 at Google Cloud • Distributed Systems",
        company: "Google",
        passout_year: 2021,
        verified: true,
        role: "user",
        category: "Hiring & Referrals",
        is_referral: true,
        content:
          "🚀 Google Cloud India — Referral Window Open (Batch 2024–2026)\n\nMy infra org in Bengaluru & Hyderabad is hiring University Grads and SDE-1s. Strong Go/Java/C++ + OS/Networking fundamentals help a lot.\n\nComment below or use the Jobs tab to submit a Referral Request with your 1-page resume link!",
        created_at: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
        like_count: 34,
        repost_count: 8,
        user_liked: false,
        user_reposted: false,
        user_bookmarked: false,
        comments: [
          {
            id: "c-seed-1",
            user_id: "alum-104",
            first_name: "Ananya",
            last_name: "Singh",
            content: "Boosting this for our 2025 & 2026 batches! Happy to review resumes for frontend-heavy folks too.",
            created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
            replies: [
              {
                id: "r-seed-1",
                user_id: "alum-101",
                first_name: "Aarav",
                last_name: "Mahato",
                content: "Thanks Ananya! Together we've placed 11 CEC grads across Tier-1 teams this year.",
                created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
              },
            ],
          },
        ],
      },
      {
        id: "post-seed-2",
        user_id: "alum-102",
        first_name: "Priya",
        last_name: "Kumari",
        headline: "Co-Founder & CTO at FinLedger (YC W24)",
        company: "FinLedger",
        passout_year: 2020,
        verified: true,
        role: "user",
        category: "Tech & Startups",
        is_referral: false,
        content:
          "From hostel Wi-Fi hackathons at Chaibasa Engineering College to demo day in San Francisco.\n\nIf you're building a side project in college right now: ship it publicly, put it on GitHub, and talk to 10 users. Credentials matter far less than proof of execution.",
        created_at: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
        like_count: 58,
        repost_count: 14,
        user_liked: true,
        user_reposted: false,
        user_bookmarked: true,
        comments: [],
      },
      {
        id: "post-seed-3",
        user_id: "alum-105",
        first_name: "Vikram",
        last_name: "Tudu",
        headline: "Software Engineer II at Microsoft",
        company: "Microsoft",
        passout_year: 2019,
        verified: true,
        role: "user",
        category: "Mentorship",
        is_referral: false,
        content:
          "Hosting 1:1 System Design & Resume Roasts this Sunday (11 AM – 1 PM IST) for CEC juniors.\n\nDrop your biggest interview blocker in the replies and I'll cover the top 5 live!",
        created_at: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
        like_count: 27,
        repost_count: 4,
        user_liked: false,
        user_reposted: false,
        user_bookmarked: false,
        comments: [],
      },
      {
        id: "post-seed-4",
        user_id: "alum-107",
        first_name: "Devraj",
        last_name: "Munda",
        headline: "Embedded Firmware Engineer at Tata Elxsi",
        company: "Tata Elxsi",
        passout_year: 2021,
        verified: true,
        role: "user",
        category: "Campus News",
        is_referral: false,
        content:
          "CEC Winter Tech Symposium & Alumni Reunion dates are officially locked! Check out the new Events & Reunions tab to RSVP and view the AI-curated agenda.",
        created_at: new Date(Date.now() - 1000 * 60 * 720).toISOString(),
        like_count: 19,
        repost_count: 3,
        user_liked: false,
        user_reposted: false,
        user_bookmarked: false,
        comments: [],
      },
    ];
    writeStore(KEYS.POSTS, initialPosts);
  }

  if (!localStorage.getItem(KEYS.JOBS)) {
    writeStore(KEYS.JOBS, generateJobOpportunities(5));
  }

  if (!localStorage.getItem(KEYS.APPLICATIONS)) {
    writeStore(KEYS.APPLICATIONS, {});
  }

  if (!localStorage.getItem(KEYS.CONNECTIONS)) {
    writeStore(KEYS.CONNECTIONS, {
      accepted: ["alum-101", "alum-104"],
      incomingPending: ["alum-103", "alum-106"],
      outgoingPending: ["alum-108"],
    });
  }

  if (!localStorage.getItem(KEYS.INBOX)) {
    writeStore(KEYS.INBOX, [
      {
        roomId: "room-alum-101",
        partnerId: "alum-101",
        hasUnread: true,
        messages: [
          {
            id: "m-1",
            sender_id: "alum-101",
            message: "Hey Rahul! Saw your recent full-stack project on the feed. Really clean architecture.",
            created_at: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
            read_status: "read",
          },
          {
            id: "m-2",
            sender_id: "alum-101",
            message: "Whenever your 1-page resume is updated, send the link over — happy to refer you for the Google Cloud 2026 cohort.",
            created_at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
            read_status: "delivered",
          },
        ],
      },
      {
        roomId: "room-alum-104",
        partnerId: "alum-104",
        hasUnread: false,
        messages: [
          {
            id: "m-3",
            sender_id: "demo-user-1",
            message: "Hi Ananya! Thanks for accepting my connection request. Loved your Razorpay Design Systems post.",
            created_at: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
            read_status: "read",
          },
          {
            id: "m-4",
            sender_id: "alum-104",
            message: "Anytime Rahul! Let me know if you want feedback on your React portfolio before applying.",
            created_at: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
            read_status: "read",
          },
        ],
      },
    ]);
  }

  if (!localStorage.getItem(KEYS.EVENTS)) {
    writeStore(KEYS.EVENTS, [
      {
        id: "evt-1",
        title: "Annual CEC Alumni Reunion & Career Summit 2026",
        category: "Annual Alumni Reunion",
        date: "Jan 18, 2027 • 10:00 AM IST",
        location: "CEC Main Auditorium, Chaibasa + Live Stream",
        host: "CEC Alumni Association & Batch '19–'22 Leads",
        attendees: 142,
        rsvpStatus: "going",
        description:
          "Our flagship annual gathering bringing together alumni from Google, Microsoft, TCS, startups, and core engineering leaders with final-year students for keynotes, mentorship tables, and campus tour.",
      },
      {
        id: "evt-2",
        title: "Cracking Off-Campus SDE & Referral Pipelines",
        category: "Virtual Tech Talk",
        date: "Dec 15, 2026 • 8:00 PM IST",
        location: "Google Meet (Virtual)",
        host: "Aarav Mahato (Google) & Ananya Singh (Razorpay)",
        attendees: 89,
        rsvpStatus: null,
        description:
          "Live AMA covering cold outreach that actually gets replies, resume ATS optimization, and how to stand out in alumni referral queues.",
      },
      {
        id: "evt-3",
        title: "Bengaluru CEC Chapter Coffee & Builders Meetup",
        category: "City Chapter Meetup",
        date: "Dec 22, 2026 • 4:30 PM IST",
        location: "Indiranagar, Bengaluru",
        host: "Priya Kumari (FinLedger YC W24)",
        attendees: 36,
        rsvpStatus: "interested",
        description:
          "Informal Sunday evening meetup for CEC alumni and interns in Bengaluru. Lightning project demos, founder stories, and hiring table.",
      },
      {
        id: "evt-4",
        title: "CEC Winter Buildathon: AI & Campus Tools",
        category: "Hackathon",
        date: "Jan 04, 2027 • 24 Hours",
        location: "Hybrid (Campus Lab + Discord)",
        host: "Meera Patel (Atlassian) & Coding Club",
        attendees: 64,
        rsvpStatus: null,
        description:
          "24-hour product sprint mentored by CEC alumni engineers. Top teams win cloud credits, 1:1 mock interviews, and internship fast-tracks.",
      },
    ]);
  }
};

export const isDemoSession = () => localStorage.getItem(KEYS.DEMO_MODE) === "true";

export const setDemoSession = (enabled, customUser = null) => {
  ensureSeedData();
  if (enabled) {
    localStorage.setItem(KEYS.DEMO_MODE, "true");
    localStorage.setItem("token", "demo-local-token");
    if (customUser) writeStore(KEYS.USER, customUser);
    else if (!localStorage.getItem(KEYS.USER)) writeStore(KEYS.USER, DEMO_USER);
  } else {
    localStorage.removeItem(KEYS.DEMO_MODE);
  }
  emitSync();
};

export const getLocalUser = () => {
  ensureSeedData();
  return readStore(KEYS.USER, DEMO_USER);
};

export const updateLocalUser = (updates) => {
  const curr = getLocalUser();
  const next = { ...curr, ...updates };
  return writeStore(KEYS.USER, next);
};

// ==========================================
// FEED POSTS API + LOCAL ENGINE
// ==========================================
export const getPosts = async () => {
  ensureSeedData();
  if (!isDemoSession()) {
    try {
      const res = await axios.get("/api/posts?limit=30");
      if (Array.isArray(res.data?.posts) && res.data.posts.length > 0) {
        return res.data.posts.map((p) => ({
          category: "Campus News",
          repost_count: 0,
          user_bookmarked: false,
          user_reposted: false,
          verified: true,
          ...p,
        }));
      }
    } catch {
      // Fallback smoothly to local store
    }
  }
  return readStore(KEYS.POSTS, []);
};

export const createPost = async ({ content, category = "Campus News", isReferral = false }, user) => {
  ensureSeedData();
  const newPost = {
    id: `post-${Date.now()}`,
    user_id: user?.id || DEMO_USER.id,
    first_name: user?.first_name || "Rahul",
    last_name: user?.last_name || "Sharma",
    headline: user?.headline || "CEC Community Member",
    company: user?.company || "Chaibasa Engineering College",
    passout_year: user?.passout_year || 2026,
    verified: true,
    role: user?.role || "user",
    category,
    is_referral: isReferral,
    content,
    created_at: new Date().toISOString(),
    like_count: 0,
    repost_count: 0,
    user_liked: false,
    user_reposted: false,
    user_bookmarked: false,
    comments: [],
  };

  if (!isDemoSession()) {
    try {
      const res = await axios.post("/api/posts", { content });
      if (res.data?.post) {
        newPost.id = res.data.post.id;
      }
    } catch {
      // keep local
    }
  }

  const posts = readStore(KEYS.POSTS, []);
  writeStore(KEYS.POSTS, [newPost, ...posts]);
  return newPost;
};

export const injectAIPost = (category = "All") => {
  ensureSeedData();
  const aiPost = generateLivePost(category);
  const posts = readStore(KEYS.POSTS, []);
  writeStore(KEYS.POSTS, [aiPost, ...posts]);
  return aiPost;
};

export const simulateLiveFeedPulse = () => {
  ensureSeedData();
  const posts = readStore(KEYS.POSTS, []);
  if (posts.length === 0) return injectAIPost("All");

  const roll = Math.random();
  if (roll < 0.55) {
    return { type: "post", item: injectAIPost("All") };
  }

  // Add a live comment or like boost to a recent post
  const idx = Math.floor(Math.random() * Math.min(4, posts.length));
  const target = { ...posts[idx] };
  if (roll < 0.8) {
    const newComment = generateLiveComment(target);
    target.comments = [...(target.comments || []), newComment];
    posts[idx] = target;
    writeStore(KEYS.POSTS, posts);
    return { type: "comment", postId: target.id, comment: newComment };
  }

  target.like_count = (parseInt(target.like_count, 10) || 0) + 1;
  posts[idx] = target;
  writeStore(KEYS.POSTS, posts);
  return { type: "like", postId: target.id };
};

export const togglePostLike = async (postId) => {
  const posts = readStore(KEYS.POSTS, []);
  const next = posts.map((p) => {
    if (String(p.id) !== String(postId)) return p;
    const liked = !p.user_liked;
    return {
      ...p,
      user_liked: liked,
      like_count: Math.max(0, (parseInt(p.like_count, 10) || 0) + (liked ? 1 : -1)),
    };
  });
  writeStore(KEYS.POSTS, next);
  if (!isDemoSession() && !String(postId).startsWith("post-") && !String(postId).startsWith("ai-")) {
    axios.post(`/api/posts/${postId}/like`).catch(() => {});
  }
  return next.find((p) => String(p.id) === String(postId));
};

export const togglePostBookmark = (postId) => {
  const posts = readStore(KEYS.POSTS, []);
  const next = posts.map((p) =>
    String(p.id) === String(postId) ? { ...p, user_bookmarked: !p.user_bookmarked } : p
  );
  writeStore(KEYS.POSTS, next);
  return next.find((p) => String(p.id) === String(postId));
};

export const togglePostRepost = (postId) => {
  const posts = readStore(KEYS.POSTS, []);
  const next = posts.map((p) => {
    if (String(p.id) !== String(postId)) return p;
    const reposted = !p.user_reposted;
    return {
      ...p,
      user_reposted: reposted,
      repost_count: Math.max(0, (parseInt(p.repost_count, 10) || 0) + (reposted ? 1 : -1)),
    };
  });
  writeStore(KEYS.POSTS, next);
  return next.find((p) => String(p.id) === String(postId));
};

export const addPostComment = async (postId, content, user, parentCommentId = null) => {
  const newComment = {
    id: `c-${Date.now()}`,
    user_id: user?.id || DEMO_USER.id,
    first_name: user?.first_name || "Rahul",
    last_name: user?.last_name || "Sharma",
    role: user?.role || "user",
    content,
    created_at: new Date().toISOString(),
    replies: [],
  };

  if (!isDemoSession() && !parentCommentId && !String(postId).startsWith("ai-")) {
    try {
      const res = await axios.post(`/api/posts/${postId}/comments`, { content });
      if (res.data?.comment?.id) newComment.id = res.data.comment.id;
    } catch {}
  }

  const posts = readStore(KEYS.POSTS, []);
  const next = posts.map((p) => {
    if (String(p.id) !== String(postId)) return p;
    if (!parentCommentId) {
      return { ...p, comments: [...(p.comments || []), newComment] };
    }
    return {
      ...p,
      comments: (p.comments || []).map((c) =>
        String(c.id) === String(parentCommentId)
          ? { ...c, replies: [...(c.replies || []), newComment] }
          : c
      ),
    };
  });
  writeStore(KEYS.POSTS, next);
  return next.find((p) => String(p.id) === String(postId));
};

export const deletePostComment = async (postId, commentId, parentCommentId = null) => {
  if (!isDemoSession() && !String(commentId).startsWith("c-") && !String(commentId).startsWith("ai-")) {
    axios.delete(`/api/posts/comments/${commentId}`).catch(() => {});
  }
  const posts = readStore(KEYS.POSTS, []);
  const next = posts.map((p) => {
    if (String(p.id) !== String(postId)) return p;
    if (!parentCommentId) {
      return { ...p, comments: (p.comments || []).filter((c) => String(c.id) !== String(commentId)) };
    }
    return {
      ...p,
      comments: (p.comments || []).map((c) =>
        String(c.id) === String(parentCommentId)
          ? { ...c, replies: (c.replies || []).filter((r) => String(r.id) !== String(commentId)) }
          : c
      ),
    };
  });
  writeStore(KEYS.POSTS, next);
  return next.find((p) => String(p.id) === String(postId));
};

export const deletePostById = async (postId) => {
  if (!isDemoSession() && !String(postId).startsWith("post-") && !String(postId).startsWith("ai-")) {
    axios.delete(`/api/posts/${postId}`).catch(() => {});
  }
  const posts = readStore(KEYS.POSTS, []);
  writeStore(KEYS.POSTS, posts.filter((p) => String(p.id) !== String(postId)));
};

// ==========================================
// JOBS & REFERRALS
// ==========================================
export const getJobs = async () => {
  ensureSeedData();
  if (!isDemoSession()) {
    try {
      const res = await axios.get("/api/jobs");
      if (Array.isArray(res.data?.jobs) && res.data.jobs.length > 0) {
        return res.data.jobs;
      }
    } catch {}
  }
  return readStore(KEYS.JOBS, []);
};

export const saveJob = async (form, user, editId = null) => {
  ensureSeedData();
  const jobs = readStore(KEYS.JOBS, []);
  const payload = {
    id: editId || `job-${Date.now()}`,
    posted_by: user?.id || DEMO_USER.id,
    first_name: user?.first_name || "Rahul",
    last_name: user?.last_name || "Sharma",
    title: form.title,
    company: form.company,
    location: form.location,
    job_type: form.jobType || form.job_type || "Full-time",
    experience_level: form.experienceLevel || form.experience_level || "Entry-level",
    salary_range: form.salaryRange || form.salary_range || "",
    apply_link: form.applyLink || form.apply_link || "",
    description: form.description,
    requirements: form.requirements,
    batch_eligibility: form.batchEligibility || "2024, 2025, 2026",
    tech_stack: Array.isArray(form.techStack)
      ? form.techStack
      : String(form.techStack || "React, Node.js")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
    is_referral: Boolean(form.isReferral),
    created_at: new Date().toISOString(),
  };

  if (editId) {
    const updated = jobs.map((j) => (String(j.id) === String(editId) ? { ...j, ...payload } : j));
    writeStore(KEYS.JOBS, updated);
    return updated;
  }

  writeStore(KEYS.JOBS, [payload, ...jobs]);
  return [payload, ...jobs];
};

export const deleteJobById = async (jobId) => {
  const jobs = readStore(KEYS.JOBS, []);
  const next = jobs.filter((j) => String(j.id) !== String(jobId));
  writeStore(KEYS.JOBS, next);
  return next;
};

export const refreshJobsWithAI = () => {
  ensureSeedData();
  const jobs = readStore(KEYS.JOBS, []);
  const fresh = generateJobOpportunities(2);
  const next = [...fresh, ...jobs];
  writeStore(KEYS.JOBS, next);
  return next;
};

export const getApplications = () => {
  ensureSeedData();
  return readStore(KEYS.APPLICATIONS, {});
};

export const submitJobApplication = (jobId, { type, resumeLink, pitch }) => {
  const apps = getApplications();
  apps[jobId] = {
    jobId,
    status: type === "referral" ? "Referral Requested" : "Applied",
    resumeLink,
    pitch,
    updatedAt: new Date().toISOString(),
  };
  writeStore(KEYS.APPLICATIONS, apps);
  return apps;
};

export const updateApplicationStatus = (jobId, status) => {
  const apps = getApplications();
  if (apps[jobId]) {
    apps[jobId] = { ...apps[jobId], status, updatedAt: new Date().toISOString() };
    writeStore(KEYS.APPLICATIONS, apps);
  }
  return apps;
};

// ==========================================
// ALUMNI DIRECTORY & CONNECTIONS STATE MACHINE
// ==========================================
export const getAlumniDirectory = async () => {
  ensureSeedData();
  const localAlumni = readStore(KEYS.ALUMNI, SEED_ALUMNI);
  if (!isDemoSession()) {
    try {
      const res = await axios.get("/api/users/directory?limit=100");
      if (Array.isArray(res.data?.users) && res.data.users.length > 0) {
        return res.data.users;
      }
    } catch {}
  }
  return localAlumni;
};

export const getAlumniById = async (id, currentUser) => {
  if (currentUser && String(currentUser.id) === String(id)) return currentUser;
  const list = await getAlumniDirectory();
  return list.find((u) => String(u.id) === String(id)) || null;
};

export const getConnectionsState = () => {
  ensureSeedData();
  return readStore(KEYS.CONNECTIONS, {
    accepted: [],
    incomingPending: [],
    outgoingPending: [],
  });
};

export const getConnectionStatusForUser = (userId) => {
  const state = getConnectionsState();
  if (state.accepted.includes(String(userId))) return "accepted";
  if (state.outgoingPending.includes(String(userId))) return "pending";
  if (state.incomingPending.includes(String(userId))) return "incoming";
  return "not_connected";
};

export const sendConnectionRequest = (userId) => {
  const state = getConnectionsState();
  const id = String(userId);
  if (!state.accepted.includes(id) && !state.outgoingPending.includes(id)) {
    state.outgoingPending = [...state.outgoingPending, id];
    writeStore(KEYS.CONNECTIONS, state);
  }
  return state;
};

export const acceptIncomingRequest = (userId) => {
  const state = getConnectionsState();
  const id = String(userId);
  state.incomingPending = state.incomingPending.filter((x) => x !== id);
  if (!state.accepted.includes(id)) state.accepted = [...state.accepted, id];
  return writeStore(KEYS.CONNECTIONS, state);
};

export const rejectIncomingRequest = (userId) => {
  const state = getConnectionsState();
  const id = String(userId);
  state.incomingPending = state.incomingPending.filter((x) => x !== id);
  return writeStore(KEYS.CONNECTIONS, state);
};

export const removeOrCancelConnection = (userId) => {
  const state = getConnectionsState();
  const id = String(userId);
  state.accepted = state.accepted.filter((x) => x !== id);
  state.outgoingPending = state.outgoingPending.filter((x) => x !== id);
  return writeStore(KEYS.CONNECTIONS, state);
};

// ==========================================
// MESSAGES INBOX
// ==========================================
export const getInboxThreads = () => {
  ensureSeedData();
  const threads = readStore(KEYS.INBOX, []);
  const alumni = readStore(KEYS.ALUMNI, SEED_ALUMNI);
  return threads.map((t) => ({
    ...t,
    partner: alumni.find((a) => String(a.id) === String(t.partnerId)) || {
      id: t.partnerId,
      first_name: "CEC",
      last_name: "Alumnus",
      headline: "Chaibasa Engineering College",
    },
  }));
};

export const openOrCreateThread = (partnerId) => {
  ensureSeedData();
  const threads = readStore(KEYS.INBOX, []);
  const idx = threads.findIndex((t) => String(t.partnerId) === String(partnerId));
  if (idx >= 0) {
    threads[idx] = {
      ...threads[idx],
      hasUnread: false,
      messages: threads[idx].messages.map((m) => ({ ...m, read_status: "read" })),
    };
    writeStore(KEYS.INBOX, threads);
    return getInboxThreads().find((t) => String(t.partnerId) === String(partnerId));
  }
  const newThread = {
    roomId: `room-${partnerId}`,
    partnerId: String(partnerId),
    hasUnread: false,
    messages: [],
  };
  writeStore(KEYS.INBOX, [newThread, ...threads]);
  return getInboxThreads().find((t) => String(t.partnerId) === String(partnerId));
};

export const sendThreadMessage = (partnerId, text, senderId) => {
  const threads = readStore(KEYS.INBOX, []);
  const msg = {
    id: `msg-${Date.now()}`,
    sender_id: senderId,
    message: text,
    created_at: new Date().toISOString(),
    read_status: "delivered",
  };
  const idx = threads.findIndex((t) => String(t.partnerId) === String(partnerId));
  if (idx >= 0) {
    threads[idx] = { ...threads[idx], messages: [...threads[idx].messages, msg], hasUnread: false };
  } else {
    threads.unshift({ roomId: `room-${partnerId}`, partnerId: String(partnerId), hasUnread: false, messages: [msg] });
  }
  writeStore(KEYS.INBOX, threads);
  return msg;
};

export const appendPartnerReply = (partnerId, userMessage) => {
  const alumni = readStore(KEYS.ALUMNI, SEED_ALUMNI);
  const partner = alumni.find((a) => String(a.id) === String(partnerId));
  const lower = (userMessage || "").toLowerCase();

  let reply = `Thanks for reaching out! Happy to help fellow CEC folks whenever I can. What are you currently working on?`;
  if (lower.includes("referral") || lower.includes("resume") || lower.includes("role")) {
    reply = `Got it! Drop your 1-page resume link and the exact role ID at ${partner?.company || "our team"} — I review referrals every Friday evening.`;
  } else if (lower.includes("interview") || lower.includes("dsa") || lower.includes("prep")) {
    reply = `Great focus! Make sure your core projects are deployed and you can explain trade-offs clearly. Let's do a quick 15-min review soon.`;
  } else if (lower.includes("hi") || lower.includes("hello") || lower.includes("hey")) {
    reply = `Hey! Great connecting with you from CEC. Hope classes & projects are going strong!`;
  }

  const threads = readStore(KEYS.INBOX, []);
  const msg = {
    id: `msg-reply-${Date.now()}`,
    sender_id: String(partnerId),
    message: reply,
    created_at: new Date().toISOString(),
    read_status: "read",
  };
  const idx = threads.findIndex((t) => String(t.partnerId) === String(partnerId));
  if (idx >= 0) {
    threads[idx] = { ...threads[idx], messages: [...threads[idx].messages, msg] };
    writeStore(KEYS.INBOX, threads);
  }
  return msg;
};

export const deleteThread = (partnerId) => {
  const threads = readStore(KEYS.INBOX, []);
  writeStore(KEYS.INBOX, threads.filter((t) => String(t.partnerId) !== String(partnerId)));
};

// ==========================================
// EVENTS & REUNIONS
// ==========================================
export const getEvents = () => {
  ensureSeedData();
  return readStore(KEYS.EVENTS, []);
};

export const updateEventRSVP = (eventId, status) => {
  const events = getEvents();
  const next = events.map((ev) => {
    if (ev.id !== eventId) return ev;
    const wasGoing = ev.rsvpStatus === "going";
    const willGo = status === "going";
    const delta = !wasGoing && willGo ? 1 : wasGoing && !willGo ? -1 : 0;
    return {
      ...ev,
      rsvpStatus: status,
      attendees: Math.max(0, (ev.attendees || 0) + delta),
    };
  });
  return writeStore(KEYS.EVENTS, next);
};

export const createEventWithAI = () => {
  const events = getEvents();
  const newEv = generateNewAIEvent();
  return writeStore(KEYS.EVENTS, [newEv, ...events]);
};

export const createCustomEvent = (form) => {
  const events = getEvents();
  const newEv = {
    id: `evt-${Date.now()}`,
    title: form.title,
    category: form.category || "Virtual Tech Talk",
    date: form.date,
    location: form.location,
    host: form.host,
    description: form.description,
    attendees: 1,
    rsvpStatus: "going",
  };
  return writeStore(KEYS.EVENTS, [newEv, ...events]);
};

export const getNavIndicators = () => {
  ensureSeedData();
  const threads = readStore(KEYS.INBOX, []);
  const conn = getConnectionsState();
  const jobs = readStore(KEYS.JOBS, []);
  return {
    unreadMessages: threads.filter((t) => t.hasUnread).length,
    pendingRequests: conn.incomingPending.length,
    activeJobs: jobs.length,
  };
};
