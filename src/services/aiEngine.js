// src/services/aiEngine.js
// ConnectAI Engine: Supports Real LLM API Key (OpenAI / Gemini) + Built-in Smart Simulation Engine

const AI_CONFIG_KEY = "ca_ai_config_v1";

export const getAIConfig = () => {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return { provider: "simulation", apiKey: "", model: "", autoStream: false };
    return { provider: "simulation", apiKey: "", model: "", autoStream: false, ...JSON.parse(raw) };
  } catch {
    return { provider: "simulation", apiKey: "", model: "", autoStream: false };
  }
};

export const saveAIConfig = (config) => {
  const next = { ...getAIConfig(), ...config };
  localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(next));
  return next;
};

// Optional live LLM call when user supplies an API key in ConnectAI Settings
async function callRealLLM(systemPrompt, userPrompt) {
  const cfg = getAIConfig();
  if (!cfg.apiKey || cfg.provider === "simulation") return null;

  try {
    if (cfg.provider === "gemini") {
      const model = cfg.model || "gemini-2.5-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cfg.apiKey.trim())}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 450 },
          }),
        }
      );
      if (!res.ok) throw new Error("Gemini API error");
      const data = await res.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    }

    if (cfg.provider === "openai") {
      const model = cfg.model || "gpt-4o-mini";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 450,
        }),
      });
      if (!res.ok) throw new Error("OpenAI API error");
      const data = await res.json();
      return data?.choices?.[0]?.message?.content?.trim() || null;
    }
  } catch (err) {
    console.warn("ConnectAI falling back to smart simulation:", err.message);
    return null;
  }
  return null;
}

// ==========================================
// REALISTIC CEC ALUMNI POOL & TEMPLATES
// ==========================================
export const SEED_ALUMNI = [
  {
    id: "alum-101",
    first_name: "Aarav",
    last_name: "Mahato",
    email: "aarav.mahato@cec-alumni.in",
    headline: "SDE-2 at Google Cloud • Distributed Systems",
    company: "Google",
    location: "Bengaluru, India",
    passout_year: 2021,
    branch: "CSE",
    college_name: "Chaibasa Engineering College",
    open_to: "Offering Referrals & Mentorship",
    verified: true,
    skills: ["Go", "Kubernetes", "System Design", "Distributed Systems", "C++"],
    bio: "CEC '21 CSE grad. Built campus coding club from scratch. Happy to review resumes and refer strong backend/full-stack engineers to Google Cloud teams.",
    linkedin_url: "https://linkedin.com",
    github_url: "https://github.com",
  },
  {
    id: "alum-102",
    first_name: "Priya",
    last_name: "Kumari",
    email: "priya.k@cec-alumni.in",
    headline: "Co-Founder & CTO at FinLedger (YC W24)",
    company: "FinLedger",
    location: "Bengaluru, India",
    passout_year: 2020,
    branch: "CSE",
    college_name: "Chaibasa Engineering College",
    open_to: "Hiring for my Team",
    verified: true,
    skills: ["TypeScript", "React", "Node.js", "PostgreSQL", "Product Engineering"],
    bio: "Left my SDE job in 2023 to build automated treasury tooling for Indian SMBs. Always hiring high-agency CEC grads for founding engineer & internship roles.",
    linkedin_url: "https://linkedin.com",
    github_url: "https://github.com",
  },
  {
    id: "alum-103",
    first_name: "Rohan",
    last_name: "Soren",
    email: "rohan.soren@cec-alumni.in",
    headline: "Senior Systems Engineer at TCS Digital",
    company: "TCS",
    location: "Pune, India",
    passout_year: 2022,
    branch: "ECE",
    college_name: "Chaibasa Engineering College",
    open_to: "Offering Referrals & Mentorship",
    verified: true,
    skills: ["Java", "Spring Boot", "Microservices", "AWS", "SQL"],
    bio: "Cracked TCS Digital off-campus from ECE '22. Guiding final-year students on NQT prep, Core CS fundamentals, and first-job transition.",
    linkedin_url: "https://linkedin.com",
    github_url: "https://github.com",
  },
  {
    id: "alum-104",
    first_name: "Ananya",
    last_name: "Singh",
    email: "ananya.singh@cec-alumni.in",
    headline: "Frontend Platform Engineer at Razorpay",
    company: "Razorpay",
    location: "Bengaluru, India",
    passout_year: 2022,
    branch: "CSE",
    college_name: "Chaibasa Engineering College",
    open_to: "Offering Referrals & Mentorship",
    verified: true,
    skills: ["React", "Design Systems", "Next.js", "Performance", "GraphQL"],
    bio: "Obsessed with micro-interactions, accessible UI systems, and frontend architecture. Reach out for Razorpay frontend/SDE-1 referral requests!",
    linkedin_url: "https://linkedin.com",
    github_url: "https://github.com",
  },
  {
    id: "alum-105",
    first_name: "Vikram",
    last_name: "Tudu",
    email: "vikram.tudu@cec-alumni.in",
    headline: "Software Engineer II at Microsoft",
    company: "Microsoft",
    location: "Hyderabad, India",
    passout_year: 2019,
    branch: "CSE",
    college_name: "Chaibasa Engineering College",
    open_to: "Offering Referrals & Mentorship",
    verified: true,
    skills: ["C#", ".NET", "Azure", "System Design", "AI Agents"],
    bio: "CEC '19 alumnus working on Azure AI orchestration in Hyderabad. Conducting mock system design & DSA interviews on weekends for CEC juniors.",
    linkedin_url: "https://linkedin.com",
    github_url: "https://github.com",
  },
  {
    id: "alum-106",
    first_name: "Sneha",
    last_name: "Verma",
    email: "sneha.verma@cec-alumni.in",
    headline: "Product Analyst at Zepto",
    company: "Zepto",
    location: "Mumbai, India",
    passout_year: 2023,
    branch: "EE",
    college_name: "Chaibasa Engineering College",
    open_to: "Collaborating on Projects",
    verified: true,
    skills: ["SQL", "Python", "Mixpanel", "A/B Testing", "Product Analytics"],
    bio: "Transitioned from Electrical Engineering to high-growth quick-commerce analytics. Happy to share analytics case studies and SQL prep sheets.",
    linkedin_url: "https://linkedin.com",
    github_url: "https://github.com",
  },
  {
    id: "alum-107",
    first_name: "Devraj",
    last_name: "Munda",
    email: "devraj.munda@cec-alumni.in",
    headline: "Embedded Firmware Engineer at Tata Elxsi",
    company: "Tata Elxsi",
    location: "Jamshedpur, India",
    passout_year: 2021,
    branch: "ECE",
    college_name: "Chaibasa Engineering College",
    open_to: "General Networking",
    verified: true,
    skills: ["Embedded C", "RTOS", "CAN Bus", "AUTOSAR", "STM32"],
    bio: "Working on EV powertrain telemetry right near home in Jamshedpur. Leading the Jharkhand CEC Alumni Chapter meetups!",
    linkedin_url: "https://linkedin.com",
    github_url: "https://github.com",
  },
  {
    id: "alum-108",
    first_name: "Meera",
    last_name: "Patel",
    email: "meera.patel@cec-alumni.in",
    headline: "SDE-1 at Atlassian • Platform Infra",
    company: "Atlassian",
    location: "Remote, India",
    passout_year: 2024,
    branch: "CSE",
    college_name: "Chaibasa Engineering College",
    open_to: "Offering Referrals & Mentorship",
    verified: true,
    skills: ["Java", "React", "AWS", "Terraform", "Docker"],
    bio: "2024 batch grad working remote at Atlassian. Recently compiled my complete off-campus internship-to-PPO playbook for CEC 2025/2026 batches.",
    linkedin_url: "https://linkedin.com",
    github_url: "https://github.com",
  },
];

const POST_TEMPLATES = [
  {
    category: "Hiring & Referrals",
    isReferral: true,
    authorIndex: 0,
    content:
      "🚀 Referral Alert — Google Cloud (Bengaluru / Hyderabad)\n\nMy team has 2 openings for Software Engineer (0–2 yrs, 2024/2025/2026 grads eligible) working on Go + Kubernetes control planes.\n\nBefore DMing:\n• Keep your resume to 1 page\n• Include 1–2 deployed backend or systems projects\n• Mention the exact job ID you're targeting\n\nDrop a comment or send an Icebreaker DM and I'll submit referrals this Friday.",
  },
  {
    category: "Tech & Startups",
    isReferral: false,
    authorIndex: 1,
    content:
      "Crossed ₹4.2 Cr ARR at FinLedger this morning — 18 months after leaving a comfortable big-tech role with two laptops and a Notion doc.\n\nBiggest lesson for CEC builders: stop waiting for the 'perfect' stack. Ship v1 to 5 real users in 7 days and listen ruthlessly to what breaks.\n\nWe're also opening 2 Founding Frontend Internships (₹35k/mo + PPO). Link in the Jobs board!",
  },
  {
    category: "Mentorship",
    isReferral: false,
    authorIndex: 4,
    content:
      "Reviewing 40+ student resumes from Batch '25 & '26 this week. Three quick fixes that will immediately 3x your shortlisting rate:\n\n1. Replace 'Worked on a project using React' with measurable impact (e.g., 'Cut bundle size by 38% and added offline sync').\n2. Put live demo + GitHub links at the top, not buried below coursework.\n3. Tailor your top 6 skills to the JD.\n\nOpening 4 mock interview slots this Sunday — comment 'MOCK' if you'd like one.",
  },
  {
    category: "Hiring & Referrals",
    isReferral: true,
    authorIndex: 3,
    content:
      "Razorpay Design Systems & Payments UI is hiring SDE-1 (Frontend) for 2024/2025 batches! ⚡\n\nStack: React 18, TypeScript, accessibility, performance profiling.\nCTC: ₹18–22 LPA + ESOPs.\n\nIf you've built crisp interactive interfaces and understand browser rendering, message me your portfolio/GitHub link for a direct fast-track referral.",
  },
  {
    category: "Campus News",
    isReferral: false,
    authorIndex: 6,
    content:
      "Incredible energy judging the Chaibasa Engineering College Winter HackFest 2026 finals! 🛠️\n\nSeeing teams from 2nd & 3rd year demoing AI agriculture diagnostics and smart grid monitors reminded me how much raw talent exists on campus. Alumni mentors are sponsoring cloud credits for the top 3 winning teams!",
  },
  {
    category: "Tech & Startups",
    isReferral: false,
    authorIndex: 7,
    content:
      "My honest Atlassian SDE-1 interview breakdown (off-campus, 2024 batch):\n\n• Round 1: DSA — Sliding window + Graph BFS (focus on clean modular code)\n• Round 2: Low-Level Design — Rate Limiter with Token Bucket + concurrency\n• Round 3: Values & Engineering Collaboration\n\nTip: Practice writing code without an IDE autocomplete and narrating trade-offs clearly.",
  },
  {
    category: "Mentorship",
    isReferral: false,
    authorIndex: 5,
    content:
      "For non-CS folks (EE / ME / CE / ECE) aiming for Product & Data roles: your branch does NOT lock you out.\n\nFocus on: SQL window functions, 2 crisp business case studies (e.g. 'Improving Zepto checkout conversion'), and Python pandas automation.\n\nHappy to share my exact prep roadmap in the comments!",
  },
  {
    category: "Hiring & Referrals",
    isReferral: true,
    authorIndex: 2,
    content:
      "Heads up for 2025 & 2026 batches: TCS Prime & Digital off-campus hiring drive opens next week.\n\nKey areas to revise: Java/C++ OOPs, SQL joins & indexing, OS scheduling, and 1 solid full-stack project you can explain end-to-end.\n\nComment below if you want our CEC alumni prep checklist!",
  },
];

const AI_COMMENTS_POOL = [
  "Super helpful breakdown! Sharing this with our 3rd-year placement prep group.",
  "Just sent you a connection request & portfolio link — would love to be considered for a referral!",
  "This is gold. The point about measurable impact on resumes changed my interview callback rate completely.",
  "Count me in for Sunday mock interviews! Working on System Design basics right now.",
  "Proud to see CEC alumni crushing it across product companies and startups alike!",
];

export const generateLivePost = (preferredCategory = "All") => {
  const candidates =
    preferredCategory && preferredCategory !== "All" && preferredCategory !== "Bookmarked"
      ? POST_TEMPLATES.filter((t) => t.category === preferredCategory)
      : POST_TEMPLATES;
  const pool = candidates.length > 0 ? candidates : POST_TEMPLATES;
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  const author = SEED_ALUMNI[tpl.authorIndex % SEED_ALUMNI.length];
  const now = new Date().toISOString();

  return {
    id: `ai-post-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    user_id: author.id,
    first_name: author.first_name,
    last_name: author.last_name,
    headline: author.headline,
    company: author.company,
    passout_year: author.passout_year,
    verified: true,
    role: "user",
    category: tpl.category,
    is_referral: tpl.isReferral,
    ai_generated: true,
    content: tpl.content,
    created_at: now,
    like_count: Math.floor(Math.random() * 24) + 6,
    repost_count: Math.floor(Math.random() * 7) + 1,
    user_liked: false,
    user_reposted: false,
    user_bookmarked: false,
    comments: [
      {
        id: `ai-c-${Date.now()}`,
        user_id: SEED_ALUMNI[(tpl.authorIndex + 2) % SEED_ALUMNI.length].id,
        first_name: SEED_ALUMNI[(tpl.authorIndex + 2) % SEED_ALUMNI.length].first_name,
        last_name: SEED_ALUMNI[(tpl.authorIndex + 2) % SEED_ALUMNI.length].last_name,
        content: AI_COMMENTS_POOL[Math.floor(Math.random() * AI_COMMENTS_POOL.length)],
        created_at: now,
        replies: [],
      },
    ],
  };
};

export const generateLiveComment = (post) => {
  const author = SEED_ALUMNI[Math.floor(Math.random() * SEED_ALUMNI.length)];
  return {
    id: `ai-live-c-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    user_id: author.id,
    first_name: author.first_name,
    last_name: author.last_name,
    role: "user",
    content: AI_COMMENTS_POOL[Math.floor(Math.random() * AI_COMMENTS_POOL.length)],
    created_at: new Date().toISOString(),
    replies: [],
  };
};

const JOB_TEMPLATES = [
  {
    title: "Software Development Engineer (SDE-1)",
    company: "Razorpay",
    location: "Bengaluru (Hybrid)",
    job_type: "Full-time",
    experience_level: "Entry-level",
    salary_range: "₹18–22 LPA",
    batch_eligibility: "2024, 2025, 2026",
    tech_stack: ["React", "TypeScript", "Node.js", "PostgreSQL"],
    is_referral: true,
    referrer_id: "alum-104",
    first_name: "Ananya",
    last_name: "Singh",
    apply_link: "https://razorpay.com/jobs/",
    description:
      "Build high-reliability merchant checkout and dashboard experiences powering millions of UPI & card transactions daily. Direct alumni referral fast-track available for CEC candidates.",
    requirements:
      "Strong fundamentals in JavaScript/TypeScript, React, REST APIs, and data structures. Portfolio or GitHub projects required.",
  },
  {
    title: "Founding Full-Stack Engineer",
    company: "FinLedger (YC W24)",
    location: "Bengaluru / Remote",
    job_type: "Full-time",
    experience_level: "Entry-level",
    salary_range: "₹14–20 LPA + Equity",
    batch_eligibility: "2023, 2024, 2025",
    tech_stack: ["TypeScript", "Next.js", "PostgreSQL", "AWS"],
    is_referral: true,
    referrer_id: "alum-102",
    first_name: "Priya",
    last_name: "Kumari",
    apply_link: "https://www.ycombinator.com/jobs",
    description:
      "Work directly with CEC '20 alumna & CTO Priya Kumari to ship automated treasury reconciliation workflows for fast-growing Indian startups.",
    requirements:
      "High ownership mindset, production TypeScript experience, and ability to ship full features end-to-end.",
  },
  {
    title: "Cloud Platform Engineer (University Grad)",
    company: "Google",
    location: "Bengaluru / Hyderabad",
    job_type: "Full-time",
    experience_level: "Entry-level",
    salary_range: "₹28–36 LPA",
    batch_eligibility: "2025, 2026",
    tech_stack: ["Go", "C++", "Kubernetes", "Distributed Systems"],
    is_referral: true,
    referrer_id: "alum-101",
    first_name: "Aarav",
    last_name: "Mahato",
    apply_link: "https://careers.google.com/",
    description:
      "Join Google Cloud Infrastructure teams building resilient multi-region orchestration services. Aarav (CEC '21) is actively referring qualified final-year & recent grads.",
    requirements:
      "Strong DSA, OS/Networking fundamentals, and experience with Go, Python, Java, or C++.",
  },
  {
    title: "Systems Engineer — Digital & Prime Drive",
    company: "TCS",
    location: "Pune / Kolkata / Pan-India",
    job_type: "Full-time",
    experience_level: "Entry-level",
    salary_range: "₹7–11.5 LPA",
    batch_eligibility: "2025, 2026",
    tech_stack: ["Java", "Spring Boot", "SQL", "AWS"],
    is_referral: false,
    referrer_id: "alum-103",
    first_name: "Rohan",
    last_name: "Soren",
    apply_link: "https://www.tcs.com/careers",
    description:
      "Off-campus hiring drive for Digital and Prime engineering cadres across enterprise cloud modernization and AI integration units.",
    requirements:
      "B.Tech CSE/ECE/EE/IT with strong problem-solving, SQL, and OOP fundamentals.",
  },
  {
    title: "Product & Business Analyst",
    company: "Zepto",
    location: "Mumbai",
    job_type: "Full-time",
    experience_level: "Entry-level",
    salary_range: "₹12–16 LPA",
    batch_eligibility: "2024, 2025, 2026",
    tech_stack: ["SQL", "Python", "Looker", "Product Analytics"],
    is_referral: true,
    referrer_id: "alum-106",
    first_name: "Sneha",
    last_name: "Verma",
    apply_link: "https://www.zeptonow.com/careers",
    description:
      "Analyze dark-store fulfillment funnels, rider ETA variance, and retention cohorts to drive 10-minute delivery unit economics.",
    requirements:
      "Advanced SQL, Python data manipulation, and structured business problem solving. Open to all engineering branches.",
  },
  {
    title: "Software Engineering Intern (Summer '26)",
    company: "Atlassian",
    location: "Remote, India",
    job_type: "Internship",
    experience_level: "Entry-level",
    salary_range: "₹1.3L / month",
    batch_eligibility: "2026, 2027",
    tech_stack: ["Java", "React", "AWS", "Docker"],
    is_referral: true,
    referrer_id: "alum-108",
    first_name: "Meera",
    last_name: "Patel",
    apply_link: "https://www.atlassian.com/company/careers",
    description:
      "12-week remote engineering internship with high PPO conversion rate working on Jira & Confluence developer workflows.",
    requirements:
      "Pre-final year B.Tech students with strong CS fundamentals and clean coding habits.",
  },
];

export const generateJobOpportunities = (count = 2) => {
  const shuffled = [...JOB_TEMPLATES].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count).map((tpl, idx) => ({
    ...tpl,
    id: `ai-job-${Date.now()}-${idx}`,
    posted_by: tpl.referrer_id,
    created_at: new Date().toISOString(),
    ai_sourced: true,
    application_count: Math.floor(Math.random() * 14) + 2,
  }));
};

export const polishPostWithAI = async (rawText, mode = "engaging") => {
  const trimmed = (rawText || "").trim();
  if (!trimmed) return "";

  const llmRes = await callRealLLM(
    "You are ConnectAI, an editorial assistant for an engineering college alumni network (inspired by Peerlist and Linear). Rewrite the user's rough note into a crisp, authentic, scannable post under 160 words. Avoid cringe corporate buzzwords.",
    mode === "referral"
      ? `Turn this into a clear, helpful job referral post with role, eligibility, and how to apply:\n\n${trimmed}`
      : `Polish this alumni network update to be clear, engaging, and well-formatted:\n\n${trimmed}`
  );
  if (llmRes) return llmRes;

  // Smart Simulation rewriter
  if (mode === "referral") {
    return `🚀 Hiring / Referral Opportunity\n\n${trimmed}\n\nWhat helps your application stand out:\n• Concise 1-page resume + live GitHub/project links\n• Mention your batch year & preferred role clearly\n\nDrop a comment or send a quick message with your resume link and I'll be glad to help!`;
  }

  const sentences = trimmed
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 1) {
    return `${trimmed}\n\nAlways open to hearing thoughts from fellow CEC students and alumni — drop your perspective in the replies! ✨`;
  }

  const [lead, ...rest] = sentences;
  return `${lead}\n\n${rest.join(" ")}\n\nWould love to hear how others in the CEC network are approaching this. Let's discuss below 👇`;
};

export const generateIcebreaker = async (targetUser, currentUser) => {
  const targetName = targetUser?.first_name || "there";
  const company = targetUser?.company || "your team";
  const role = targetUser?.headline || "your work";
  const batch = targetUser?.passout_year ? `'${String(targetUser.passout_year).slice(-2)}` : "";
  const myName = currentUser?.first_name || "a fellow CEC student";
  const myBatch = currentUser?.passout_year || "2026";
  const myBranch = currentUser?.branch || "CSE";

  const llmRes = await callRealLLM(
    "You write warm, concise, respectful cold DMs (3-4 sentences max) between students/alumni from Chaibasa Engineering College.",
    `Write an outreach DM from ${myName} (Batch ${myBatch}, ${myBranch}) to ${targetUser?.first_name} ${targetUser?.last_name} (Batch ${targetUser?.passout_year}, ${role} at ${company}, open to: ${targetUser?.open_to || "networking"}).`
  );
  if (llmRes) return llmRes;

  if ((targetUser?.open_to || "").toLowerCase().includes("referral")) {
    return `Hi ${targetName}! I'm ${myName} from Chaibasa Engineering College (Batch ${myBatch}, ${myBranch}). Seeing your journey from CEC ${batch} to ${company} is super inspiring. I've been building projects around ${targetUser?.skills?.[0] || "full-stack engineering"} and would love 5 minutes of your advice—or guidance on openings at ${company}. Thanks a ton!`;
  }

  return `Hi ${targetName}! Hope things are going great at ${company}. I'm ${myName} (${myBranch} '${String(myBatch).slice(-2)} at CEC) and really admired your work as ${role.split("•")[0].trim()}. Would love to connect and learn from your experience since graduating!`;
};

export const generateSmartReplies = async (messages, partner, currentUser) => {
  const lastMsg = messages?.[messages.length - 1]?.message || "";
  const partnerName = partner?.first_name || "there";

  const llmRes = await callRealLLM(
    "Generate exactly 3 short, natural chat reply suggestions (each under 14 words), separated by newlines with no numbering or quotes.",
    `Partner: ${partnerName} (${partner?.headline || "Alumni"}). Last message: "${lastMsg || "Starting conversation"}".`
  );
  if (llmRes) {
    const lines = llmRes
      .split("\n")
      .map((l) => l.replace(/^[-*\d.)\s"]+/, "").replace(/"$/, "").trim())
      .filter(Boolean)
      .slice(0, 3);
    if (lines.length >= 2) return lines;
  }

  const lower = lastMsg.toLowerCase();
  if (lower.includes("resume") || lower.includes("referral") || lower.includes("github")) {
    return [
      "Thanks! Sharing my 1-page resume & GitHub link right now.",
      "Appreciate the fast reply—would a 10-min chat this weekend work?",
      "Got it! Which specific role ID should I reference?",
    ];
  }
  if (lower.includes("interview") || lower.includes("prep") || lower.includes("dsa")) {
    return [
      "Super helpful! Any specific topics I should prioritize first?",
      "Thank you! I'll practice those patterns and share an update.",
      "Would love to do a quick mock session whenever you're free!",
    ];
  }
  return [
    `Thanks ${partnerName}! Really appreciate you taking the time.`,
    `Would love to hear how your team at ${partner?.company || "work"} approaches this.`,
    `Let's stay in touch—happy to share my recent project if helpful!`,
  ];
};

export const rankMentorMatches = (alumniList, currentUser) => {
  const myBranch = (currentUser?.branch || "CSE").toUpperCase();
  const myGoal = (currentUser?.open_to || "Looking for Opportunities").toLowerCase();
  const myYear = parseInt(currentUser?.passout_year || 2026, 10);

  return alumniList
    .filter((a) => String(a.id) !== String(currentUser?.id))
    .map((alum) => {
      let score = 68;
      const reasons = [];

      if ((alum.open_to || "").toLowerCase().includes("referral") || (alum.open_to || "").toLowerCase().includes("hiring")) {
        score += 14;
        reasons.push(alum.open_to);
      }
      if ((alum.branch || "").toUpperCase() === myBranch) {
        score += 9;
        reasons.push(`Same ${myBranch} branch`);
      }
      const alumYear = parseInt(alum.passout_year || 2022, 10);
      if (alumYear < myYear && myYear - alumYear <= 6) {
        score += 5;
        reasons.push(`${myYear - alumYear}y senior alumnus`);
      }
      if (myGoal.includes("opportunit") && alum.company) {
        score += 3;
        reasons.push(`Active at ${alum.company}`);
      }
      if (reasons.length === 0) reasons.push("Verified CEC Alumnus");

      return {
        ...alum,
        matchScore: Math.min(98, score),
        matchReason: reasons.slice(0, 3).join(" • "),
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
};

export const generateEventAgenda = async (event) => {
  const llmRes = await callRealLLM(
    "Create a concise 4-bullet event summary and time-boxed agenda for an engineering college alumni event.",
    `Event: ${event.title} (${event.category}) hosted by ${event.host} at ${event.location}. Description: ${event.description}`
  );
  if (llmRes) return llmRes;

  return [
    `AI Brief: ${event.title} brings together CEC alumni and students for focused ${event.category.toLowerCase()} networking and practical career insights.`,
    `• 00–15m: Welcome & CEC Alumni Chapter Introductions (${event.host})`,
    `• 15–45m: Deep-Dive Session — Real-world engineering & hiring lessons`,
    `• 45–65m: Live Q&A + Resume / Portfolio Lightning Reviews`,
    `• 65–90m: Open Networking Breakout & Referral Exchange`,
  ].join("\n");
};

export const generateNewAIEvent = () => {
  const templates = [
    {
      title: "AI Engineering & Agentic Workflows Deep-Dive",
      category: "Virtual Tech Talk",
      location: "Google Meet (Online)",
      host: "Vikram Tudu (Microsoft '19)",
      date: "Dec 21, 2026 • 7:30 PM IST",
      description:
        "Live architecture walkthrough of production LLM orchestration, evaluation harnesses, and how students can build standout AI engineering portfolios.",
    },
    {
      title: "Jamshedpur & Ranchi CEC Winter Chapter Meetup",
      category: "City Chapter Meetup",
      location: "Bistupur, Jamshedpur",
      host: "Devraj Munda (Tata Elxsi '21)",
      date: "Dec 28, 2026 • 5:00 PM IST",
      description:
        "Casual coffee & networking evening for CEC alumni working across Jharkhand & visiting home for the holidays.",
    },
  ];
  const tpl = templates[Math.floor(Math.random() * templates.length)];
  return {
    ...tpl,
    id: `ai-evt-${Date.now()}`,
    attendees: Math.floor(Math.random() * 28) + 18,
    rsvpStatus: null,
    ai_generated: true,
  };
};

export const testAIConnection = async () => {
  const res = await callRealLLM(
    "Reply with exactly: ConnectAI online.",
    "Ping check."
  );
  return Boolean(res);
};
