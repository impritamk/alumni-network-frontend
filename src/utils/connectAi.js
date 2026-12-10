// src/utils/connectAi.js
// Isolated, non-destructive ConnectAI Co-Pilot helper.
// Uses REACT_APP_GEMINI_API_KEY when configured, with deterministic rule-based fallbacks.

const getApiKey = () => {
  try {
    return (process.env.REACT_APP_GEMINI_API_KEY || "").trim();
  } catch {
    return "";
  }
};

export const isGeminiConfigured = () => Boolean(getApiKey());

async function callGemini(prompt, maxOutputTokens = 450) {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

/**
 * 1. AI Post Polisher (Feed Composer)
 */
export async function polishPostDraft(rawDraft, mode = "update") {
  const text = (rawDraft || "").trim();
  if (!text) return "";

  const prompt =
    mode === "referral"
      ? `Rewrite this alumni referral or job announcement so it is crisp, scannable, and clear (under 150 words). Preserve all factual details exactly and do not invent companies, links, or salaries:\n\n${text}`
      : `Polish this alumni community post so it is clear, well-structured, and engaging (under 150 words). Preserve the author's meaning and do not invent facts:\n\n${text}`;

  const llmText = await callGemini(prompt, 350);
  if (llmText) return llmText;

  // Rule-based fallback
  const cleaned = text.replace(/\n{3,}/g, "\n\n").trim();
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);

  if (mode === "referral") {
    const lines = cleaned.split("\n").map((l) => l.trim()).filter(Boolean);
    const headline = lines[0] || cleaned;
    const rest = lines.slice(1).join("\n");
    return [
      `🚀 Opportunity / Referral Update: ${headline}`,
      rest ? `\n${rest}` : "",
      `\nIf you're interested, feel free to reply below or reach out with your resume/portfolio link.`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (sentences.length <= 1) {
    return `${cleaned}\n\nThoughts or questions from fellow alumni? Let's discuss in the comments.`;
  }

  const [lead, ...body] = sentences;
  return `${lead}\n\n${body.join(" ")}`;
}

/**
 * 2. AI Job Description Formatter (Jobs Page)
 * Extracts structured fields compatible with POST /api/jobs & PUT /api/jobs/:jobId
 */
export async function parseJobDescriptionText(rawJobText) {
  const raw = (rawJobText || "").trim();
  if (!raw) return null;

  const prompt = `Extract structured job details from the text below and return ONLY valid JSON with these exact keys (use empty string "" if unknown, and choose jobType from ["Full-time","Part-time","Contract","Internship"] and experienceLevel from ["Entry-level","Mid-level","Senior","Lead"]):
{
  "title": "",
  "company": "",
  "location": "",
  "jobType": "Full-time",
  "experienceLevel": "Entry-level",
  "salaryRange": "",
  "applyLink": "",
  "description": "",
  "requirements": ""
}

Raw text:
${raw}`;

  const llmText = await callGemini(prompt, 550);
  if (llmText) {
    try {
      const jsonMatch = llmText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          title: parsed.title || "",
          company: parsed.company || "",
          location: parsed.location || "",
          jobType: ["Full-time", "Part-time", "Contract", "Internship"].includes(parsed.jobType)
            ? parsed.jobType
            : "Full-time",
          experienceLevel: ["Entry-level", "Mid-level", "Senior", "Lead"].includes(parsed.experienceLevel)
            ? parsed.experienceLevel
            : "Entry-level",
          salaryRange: parsed.salaryRange || "",
          applyLink: parsed.applyLink || "",
          description: parsed.description || raw,
          requirements: parsed.requirements || "",
        };
      }
    } catch {
      // Fall through to deterministic parser
    }
  }

  // Deterministic rule-based parser fallback
  const urlMatch = raw.match(/https?:\/\/[^\s)]+/i);
  const salaryMatch = raw.match(/(?:₹|\$|INR|USD|CTC|LPA)[^\n,.;]{1,30}/i);
  const titleMatch =
    raw.match(/(?:role|position|title|hiring for|opening for)\s*[:\-–]\s*([^\n,]+)/i) ||
    raw.match(/([A-Z][A-Za-z0-9+/.\s-]{2,40}(?:Engineer|Developer|Analyst|Intern|Manager|Designer|Architect))/);
  const companyMatch =
    raw.match(/(?:company|organization|at)\s*[:\-@]\s*([A-Z][A-Za-z0-9&.\s-]{1,35})/i) ||
    raw.match(/\bat\s+([A-Z][A-Za-z0-9&.]{1,25})/);
  const locationMatch = raw.match(/(?:location|city|office)\s*[:\-–]\s*([^\n]+)/i);

  const lower = raw.toLowerCase();
  let jobType = "Full-time";
  if (lower.includes("intern")) jobType = "Internship";
  else if (lower.includes("part-time") || lower.includes("part time")) jobType = "Part-time";
  else if (lower.includes("contract")) jobType = "Contract";

  let experienceLevel = "Entry-level";
  if (lower.includes("lead") || lower.includes("principal") || lower.includes("staff")) experienceLevel = "Lead";
  else if (lower.includes("senior") || lower.includes("sr.")) experienceLevel = "Senior";
  else if (lower.includes("mid-level") || lower.includes("2+ years") || lower.includes("3+ years")) experienceLevel = "Mid-level";

  const knownTech = [
    "React", "TypeScript", "JavaScript", "Node.js", "Python", "Java", "C++", "Go",
    "SQL", "PostgreSQL", "AWS", "Docker", "Kubernetes", "Spring Boot", "Next.js",
  ];
  const foundTech = knownTech.filter((t) =>
    new RegExp(`\\b${t.replace(/[+.]/g, "\\$&")}\\b`, "i").test(raw)
  );

  return {
    title: titleMatch ? titleMatch[1].trim() : "",
    company: companyMatch ? companyMatch[1].trim() : "",
    location: locationMatch ? locationMatch[1].trim() : lower.includes("remote") ? "Remote" : "",
    jobType,
    experienceLevel,
    salaryRange: salaryMatch ? salaryMatch[0].trim() : "",
    applyLink: urlMatch ? urlMatch[0].trim() : "",
    description: raw,
    requirements: foundTech.length > 0 ? `Tech Stack: ${foundTech.join(", ")}` : "",
  };
}

/**
 * 3. AI Cold-Outreach / Icebreaker Assistant (Directory & Messages)
 */
export async function draftIcebreakerMessage(recipient, currentUser) {
  const firstName = recipient?.first_name || "there";
  const fullName = `${recipient?.first_name || ""} ${recipient?.last_name || ""}`.trim() || "Alumnus";
  const batch = recipient?.passout_year ? `Batch ${recipient.passout_year}` : "";
  const company = recipient?.company || "";
  const role = recipient?.headline || "";
  const openTo = recipient?.open_to || "";
  const myName = currentUser?.first_name || "a fellow CEC member";
  const myBatch = currentUser?.passout_year ? `Batch ${currentUser.passout_year}` : "";
  const myBranch = currentUser?.branch || "";

  const prompt = `Write a polite, concise (2-3 sentences) networking message on an alumni platform.
Sender: ${myName}${myBatch ? `, ${myBatch}` : ""}${myBranch ? `, ${myBranch}` : ""}.
Recipient: ${fullName}${batch ? `, ${batch}` : ""}${role ? `, ${role}` : ""}${company ? ` at ${company}` : ""}${openTo ? ` (Open to: ${openTo})` : ""}.
Keep it warm, respectful, and specific without inventing details.`;

  const llmText = await callGemini(prompt, 220);
  if (llmText) return llmText;

  const senderContext = [myBatch, myBranch].filter(Boolean).join(", ");
  const senderTag = senderContext ? ` (${senderContext})` : "";
  const roleContext = company
    ? `your work${role ? ` as ${role}` : ""} at ${company}`
    : role
    ? `your work as ${role}`
    : "your journey after Chaibasa Engineering College";

  if (openTo.toLowerCase().includes("referral") || openTo.toLowerCase().includes("hiring")) {
    return `Hi ${firstName}! I'm ${myName}${senderTag} from our CEC network. Seeing ${roleContext} was inspiring—if you have a moment, I'd love to learn about your team and ask a quick question about openings.`;
  }

  return `Hi ${firstName}! I'm ${myName}${senderTag} from our CEC alumni network. I came across your profile and really appreciated ${roleContext}. Would love to connect and learn from your experience!`;
}

/**
 * 4. AI Profile Match Summary (My Network & Directory)
 * Computed deterministically from real logged-in user and alumnus profile fields.
 */
export function getProfileMatchSummary(person, currentUser) {
  if (!person || !currentUser || String(person.id) === String(currentUser.id)) {
    return null;
  }

  const reasons = [];

  if (
    person.branch &&
    currentUser.branch &&
    person.branch.trim().toLowerCase() === currentUser.branch.trim().toLowerCase()
  ) {
    reasons.push(`Same ${person.branch} branch`);
  }

  const personYear = parseInt(person.passout_year, 10);
  const myYear = parseInt(currentUser.passout_year, 10);
  if (personYear && myYear) {
    if (personYear === myYear) {
      reasons.push(`Batchmate ('${String(personYear).slice(-2)})`);
    } else if (personYear < myYear && myYear - personYear <= 6) {
      reasons.push(`${myYear - personYear}y senior alumnus`);
    } else if (personYear > myYear) {
      reasons.push(`Junior ('${String(personYear).slice(-2)})`);
    }
  }

  if (
    person.company &&
    currentUser.company &&
    person.company.trim().toLowerCase() === currentUser.company.trim().toLowerCase()
  ) {
    reasons.push(`Same company (${person.company})`);
  } else if (person.open_to) {
    if (person.open_to.toLowerCase().includes("referral")) reasons.push("Open to Referrals");
    else if (person.open_to.toLowerCase().includes("mentor")) reasons.push("Open to Mentor");
    else if (person.open_to.toLowerCase().includes("hiring")) reasons.push("Hiring");
  }

  if (
    reasons.length < 3 &&
    person.location &&
    currentUser.location &&
    person.location.split(",")[0].trim().toLowerCase() ===
      currentUser.location.split(",")[0].trim().toLowerCase()
  ) {
    reasons.push(`Same city (${person.location.split(",")[0].trim()})`);
  }

  if (reasons.length === 0) return null;
  return reasons.slice(0, 3).join(" • ");
}
