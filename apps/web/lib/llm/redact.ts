/**
 * De-identification before any text leaves for an external LLM (PRIVACY_ETHICS §3).
 * Conservative regex redaction of direct identifiers: phone numbers, emails, Aadhaar-like
 * 12-digit ids, ABHA-like 14-digit ids, URLs, and any names the caller knows (e.g. her own
 * name, trusted contact). This is a minimisation step, not a guarantee of anonymity.
 */
const PATTERNS: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]"],
  [/https?:\/\/\S+/g, "[link]"],
  [/\b\d{2}-?\d{4}-?\d{4}-?\d{4}\b/g, "[id]"], // ABHA-like 14 digits
  [/\b\d{4}\s?\d{4}\s?\d{4}\b/g, "[id]"], // Aadhaar-like 12 digits
  [/(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, "[phone]"], // Indian mobile
  [/\b\d{3,5}[\s-]?\d{6,8}\b/g, "[phone]"], // landline-ish
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function redact(text: string, knownNames: string[] = []): string {
  let out = text;
  for (const [re, rep] of PATTERNS) out = out.replace(re, rep);
  for (const n of knownNames.filter((x) => x && x.trim().length >= 2)) {
    out = out.replace(new RegExp(`\\b${esc(n.trim())}\\b`, "gi"), "[name]");
  }
  return out;
}
