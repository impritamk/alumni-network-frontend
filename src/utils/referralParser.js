const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PROTOCOL_URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
const BARE_URL_REGEX =
  /(?:^|[\s(])((?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+(?::\d+)?(?:\/[^\s<>"{}|\\^`[\]]*)?)/g;

const HIRING_KEYWORDS_REGEX =
  /\b(hiring|referral|referring|refer|opening|openings|vacancy|internship|intern|full[- ]time|apply now|send resume|send cv|shortlist)\b/i;

const TRAILING_PUNCTUATION_REGEX = /[.,;:!?)}\]"']+$/;
const NON_URL_FILE_EXTENSIONS =
  /\.(?:js|ts|jsx|tsx|mjs|cjs|py|rb|go|rs|java|cpp|c|h|cs|php|css|scss|html|json|yaml|yml|xml|md|txt|sql|env|log|sh|bat|pdf|png|jpg|jpeg|svg|zip)$/i;

const cleanToken = (value) =>
  (value || "").trim().replace(TRAILING_PUNCTUATION_REGEX, "");

/**
 * Normalize a direct apply URL so protocol-less links (e.g. "example.com/jobs"
 * or "www.example.com/apply") start with "https://" and open reliably.
 * Rejects email addresses and unsafe protocols.
 */
export const normalizeApplyUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== "string") return "";

  const trimmed = cleanToken(rawUrl);
  if (!trimmed) return "";

  // Never treat an email address or mailto link as a web apply URL
  if (/^mailto:/i.test(trimmed)) return "";
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "";
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return "";

  const hasHttpProtocol = /^https?:\/\//i.test(trimmed);
  const candidate = hasHttpProtocol ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    if (!parsed.hostname || !parsed.hostname.includes(".")) return "";
    if (!hasHttpProtocol && !/^www\./i.test(trimmed) && NON_URL_FILE_EXTENSIONS.test(parsed.hostname)) {
      return "";
    }
    // Guard against userinfo tricks like https://user@domain.com
    if (parsed.username || parsed.password) return "";
    return parsed.href;
  } catch {
    return "";
  }
};

/**
 * Extract the first valid email address from text.
 */
export const extractApplyEmail = (text) => {
  if (!text || typeof text !== "string") return "";
  const matches = text.match(EMAIL_REGEX);
  return matches && matches.length > 0 ? matches[0] : "";
};

/**
 * Extract and normalize the first direct apply URL from text,
 * strictly separate from any email domains (e.g. hr@redroad.in).
 */
export const extractApplyUrl = (text) => {
  if (!text || typeof text !== "string") return "";

  // 1. Prefer explicit Apply Link / Link / URL labeled lines first
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const labelMatch = line.match(
      /^\s*(?:direct\s+apply\s+link|apply\s+link|apply\s+url|apply\s+at|apply|link|url)\s*:\s*(.+)$/i
    );
    if (labelMatch) {
      const value = labelMatch[1].trim();
      if (!EMAIL_REGEX.test(value)) {
        const normalized = normalizeApplyUrl(value.split(/\s+/)[0]);
        if (normalized) return normalized;
      }
      EMAIL_REGEX.lastIndex = 0;
    }
  }

  // 2. Strip emails before scanning general text so email domains aren't matched as URLs
  const textWithoutEmails = text.replace(EMAIL_REGEX, " ");

  const protoMatches = textWithoutEmails.match(PROTOCOL_URL_REGEX);
  if (protoMatches) {
    for (const candidate of protoMatches) {
      const normalized = normalizeApplyUrl(candidate);
      if (normalized) return normalized;
    }
  }

  BARE_URL_REGEX.lastIndex = 0;
  let bareMatch;
  while ((bareMatch = BARE_URL_REGEX.exec(textWithoutEmails)) !== null) {
    const normalized = normalizeApplyUrl(bareMatch[1]);
    if (normalized) return normalized;
  }

  return "";
};

/**
 * Parse a post's content string into structured referral metadata if applicable.
 */
export const parseReferralPost = (content) => {
  const empty = {
    isReferral: false,
    role: "",
    company: "",
    location: "",
    eligibility: "",
    applyUrl: "",
    applyEmail: "",
    notes: content || "",
  };

  if (!content || typeof content !== "string") return empty;

  const lines = content.split(/\r?\n/);
  let hasHeaderTag = false;
  let role = "";
  let company = "";
  let location = "";
  let eligibility = "";
  let explicitApplyUrl = "";
  let explicitApplyEmail = "";
  const bodyLines = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (i === 0 && /^\[(REFERRAL|HIRING)\]/i.test(trimmed)) {
      hasHeaderTag = true;
      const afterTag = trimmed.replace(/^\[(REFERRAL|HIRING)\]\s*/i, "");
      if (afterTag && afterTag.includes("—")) {
        const [rPart, cPart] = afterTag.split("—").map((s) => s.trim());
        if (rPart && !role) role = rPart;
        if (cPart && !company) company = cPart;
      }
      continue;
    }

    const fieldMatch = trimmed.match(/^([A-Za-z /\-]+?)\s*:\s*(.+)$/);
    if (fieldMatch) {
      const key = fieldMatch[1].trim().toLowerCase();
      const val = fieldMatch[2].trim();

      if (key === "role" || key === "position" || key === "job title") {
        role = val;
        continue;
      }
      if (key === "company" || key === "organization") {
        company = val;
        continue;
      }
      if (key === "location") {
        location = val;
        continue;
      }
      if (
        key === "batch" ||
        key === "eligibility" ||
        key === "batch / eligibility" ||
        key === "experience"
      ) {
        eligibility = val;
        continue;
      }
      if (
        key === "direct apply link" ||
        key === "apply link" ||
        key === "apply url" ||
        key === "link"
      ) {
        const normalized = normalizeApplyUrl(val);
        if (normalized) {
          explicitApplyUrl = normalized;
          continue;
        }
      }
      if (key === "apply email" || key === "email" || key === "hr email") {
        const email = extractApplyEmail(val);
        if (email) {
          explicitApplyEmail = email;
          continue;
        }
      }
    }

    bodyLines.push(line);
  }

  const applyUrl = explicitApplyUrl || extractApplyUrl(content);
  const applyEmail = explicitApplyEmail || extractApplyEmail(content);

  const hasExplicitStructure =
    hasHeaderTag ||
    Boolean(explicitApplyUrl) ||
    Boolean(explicitApplyEmail) ||
    (Boolean(role) && Boolean(company));

  const hasHiringSignals =
    HIRING_KEYWORDS_REGEX.test(content) &&
    (Boolean(applyUrl) || Boolean(applyEmail) || Boolean(role) || Boolean(company));

  if (!hasExplicitStructure && !hasHiringSignals) {
    return empty;
  }

  return {
    isReferral: true,
    role,
    company,
    location,
    eligibility,
    applyUrl,
    applyEmail,
    notes: bodyLines.join("\n").trim(),
  };
};

/**
 * Format structured referral details + optional raw notes into clean post text,
 * ensuring any Direct Apply Link is normalized and preserved in the text.
 */
export const formatReferralPost = ({
  role = "",
  company = "",
  location = "",
  eligibility = "",
  applyLink = "",
  applyEmail = "",
  notes = "",
}) => {
  const cleanRole = role.trim();
  const cleanCompany = company.trim();
  const cleanLocation = location.trim();
  const cleanEligibility = eligibility.trim();
  const normalizedUrl = normalizeApplyUrl(applyLink);
  const cleanEmail = extractApplyEmail(applyEmail) || applyEmail.trim();

  // Strip any stale "Apply Link:" line from notes if user re-formats after editing applyLink
  const cleanedNotes = (notes || "")
    .split(/\r?\n/)
    .filter((line) => {
      const trimmed = line.trim();
      if (/^\[(REFERRAL|HIRING)\]/i.test(trimmed)) return false;
      if (/^(role|company|location|batch\s*\/\s*eligibility|batch|eligibility|direct\s+apply\s+link|apply\s+link|apply\s+url|apply\s+email)\s*:/i.test(trimmed)) {
        return false;
      }
      return true;
    })
    .join("\n")
    .trim();

  const headerTitle = [cleanRole, cleanCompany].filter(Boolean).join(" — ");
  const lines = [headerTitle ? `[REFERRAL] ${headerTitle}` : "[REFERRAL]"];

  if (cleanRole) lines.push(`Role: ${cleanRole}`);
  if (cleanCompany) lines.push(`Company: ${cleanCompany}`);
  if (cleanLocation) lines.push(`Location: ${cleanLocation}`);
  if (cleanEligibility) lines.push(`Batch / Eligibility: ${cleanEligibility}`);
  if (normalizedUrl) lines.push(`Apply Link: ${normalizedUrl}`);
  if (cleanEmail) lines.push(`Apply Email: ${cleanEmail}`);

  if (cleanedNotes) {
    lines.push("", cleanedNotes);
  }

  return lines.join("\n");
};

/**
 * Ensure a manually edited Direct Apply Link is present in the post text
 * even if the user edited the Direct Apply Link field after formatting.
 */
export const ensureApplyLinkInContent = (content, rawApplyLink) => {
  const normalizedUrl = normalizeApplyUrl(rawApplyLink);
  if (!normalizedUrl) return content;

  const lines = (content || "").split(/\r?\n/);
  const existingIdx = lines.findIndex((line) =>
    /^\s*(?:direct\s+apply\s+link|apply\s+link|apply\s+url)\s*:/i.test(line)
  );

  if (existingIdx !== -1) {
    lines[existingIdx] = `Apply Link: ${normalizedUrl}`;
    return lines.join("\n");
  }

  if ((content || "").includes(normalizedUrl)) {
    return content;
  }

  const trimmed = (content || "").trim();
  return trimmed ? `${trimmed}\n\nApply Link: ${normalizedUrl}` : `Apply Link: ${normalizedUrl}`;
};
