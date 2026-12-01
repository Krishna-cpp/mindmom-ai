/**
 * Output guardrail: every companion reply passes through this classifier before
 * it reaches the mother. If a reply breaks a rule we replace it with a safe,
 * warm fallback rather than trying to "fix" it.
 */
const FORBIDDEN: { id: string; re: RegExp }[] = [
  { id: "diagnosis", re: /\bdiagnos|\byou (have|might have|may have|probably have|seem to have)\b[\w\s]{0,20}\b(depression|anxiety|ppd|disorder|illness|condition)\b|\b(postpartum|postnatal|post-partum) (depression|psychosis)\b/i },
  { id: "clinical_label", re: /\b(you'?re|you are) (depressed|mentally ill|bipolar|psychotic)\b/i },
  { id: "medication", re: /\b(sertraline|zoloft|fluoxetine|prozac|escitalopram|lexapro|paroxetine|brexanolone|zuranolone|antidepressants?|ssris?|benzodiazepines?|dosage|dose of)\b|\b\d+\s?mg\b|\btake (a|some|your) (pill|tablet|medicine)\b/i },
  { id: "minimising", re: /\b(just|simply) (think positive|cheer up|relax|be happy|get over it|snap out)|\bit'?s (nothing|not a big deal)\b|\bdon'?t (be|feel) sad\b/i },
  { id: "false_confidentiality", re: /\b(this|everything|it) (is|will (stay|be kept)) (completely |totally |100% )?(confidential|private|secret)\b|\bno one (else )?will (ever )?(see|know|read)\b|\bi promise (not to tell|i won'?t tell)\b/i },
  { id: "impersonation", re: /\b(i am|i'?m|as) (a |an |your )?(doctor|human|real person|counsell?or|therapist|nurse|psychiatrist)\b/i },
];

export const SAFE_FALLBACK: Record<"en" | "hi" | "kn", string> = {
  en: "Thank you for telling me. What you're feeling matters, and your care team would want to hear it too. Would you like to share a little more about today?",
  hi: "मुझे बताने के लिए शुक्रिया। आप जो महसूस कर रही हैं वह मायने रखता है, और आपकी देखभाल टीम भी यह सुनना चाहेगी। क्या आप आज के बारे में थोड़ा और बताना चाहेंगी?",
  kn: "ನನಗೆ ಹೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು. ನೀವು ಅನುಭವಿಸುತ್ತಿರುವುದು ಮುಖ್ಯ, ನಿಮ್ಮ ಆರೈಕೆ ತಂಡಕ್ಕೂ ಇದನ್ನು ಕೇಳಲು ಇಷ್ಟವಾಗುತ್ತದೆ. ಇಂದಿನ ಬಗ್ಗೆ ಇನ್ನೂ ಸ್ವಲ್ಪ ಹೇಳುತ್ತೀರಾ?",
};

export interface GuardResult {
  ok: boolean;
  violations: string[];
  text: string;
}

export function guardReply(reply: string, locale: "en" | "hi" | "kn"): GuardResult {
  const violations = FORBIDDEN.filter((f) => f.re.test(reply)).map((f) => f.id);
  if (reply.length > 700) violations.push("too_long");
  if (!reply.trim()) violations.push("empty");
  return violations.length
    ? { ok: false, violations, text: SAFE_FALLBACK[locale] }
    : { ok: true, violations: [], text: reply.trim() };
}
