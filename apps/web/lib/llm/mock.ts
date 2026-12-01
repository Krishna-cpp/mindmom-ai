/**
 * Deterministic offline provider (default when no API key). Used for demos,
 * tests and as the fallback when the network/LLM is unavailable.
 */
import { detectLexicon } from "../safety";
import type { ChatTurn, CompanionContext, JudgeVerdict, LLMProvider } from "./types";

type Topic = "sleep" | "baby" | "alone" | "tired" | "anxious" | "good" | "default";

const REPLIES: Record<"en" | "hi" | "kn", Record<Topic, string[]>> = {
  en: {
    sleep: [
      "Broken nights wear everyone down. How have you been getting through the days after a rough night?",
      "That sounds exhausting. Is there anyone who could take one night feed so you can rest a little?",
    ],
    baby: ["You're paying such close attention to your baby. How are you feeling in yourself, apart from looking after them?"],
    alone: ["Feeling alone with all of this is really hard. Is there someone — family, a friend, your ASHA didi — you'd feel okay talking to this week?"],
    tired: ["It makes sense to feel worn out — your body and mind are doing a lot. What's one small thing that helped even a little today?"],
    anxious: [
      "Worry can feel loud in these weeks. What's been on your mind the most?",
      "That sounds like a lot to carry. Would it help to tell your nurse or counselor about these worries at your next visit?",
    ],
    good: ["I'm really glad to hear that. What made today feel a bit better?"],
    default: [
      "Thank you for sharing that with me. How has today felt for you, overall?",
      "I'm here and listening. What's been the hardest part of this week?",
    ],
  },
  hi: {
    sleep: ["रात में बार-बार जागना बहुत थका देता है। ऐसी रात के बाद दिन कैसे निकल रहा है?"],
    baby: ["आप अपने बच्चे का इतना ध्यान रख रही हैं। और आप खुद कैसा महसूस कर रही हैं?"],
    alone: ["अकेलापन महसूस करना सच में मुश्किल होता है। क्या कोई है — परिवार, दोस्त या आपकी आशा दीदी — जिनसे आप इस हफ़्ते बात कर सकें?"],
    tired: ["थकान महसूस होना स्वाभाविक है। आज किस छोटी चीज़ से थोड़ा अच्छा लगा?"],
    anxious: ["इन हफ़्तों में चिंता बहुत होती है। सबसे ज़्यादा किस बात की फ़िक्र है?"],
    good: ["यह सुनकर बहुत अच्छा लगा। आज क्या अच्छा रहा?"],
    default: ["बताने के लिए शुक्रिया। आज का दिन कुल मिलाकर कैसा रहा?"],
  },
  kn: {
    sleep: ["ರಾತ್ರಿ ಪದೇ ಪದೇ ಎದ್ದೇಳುವುದು ತುಂಬಾ ಆಯಾಸ ತರುತ್ತದೆ. ಅಂತಹ ರಾತ್ರಿಯ ನಂತರ ದಿನ ಹೇಗೆ ಕಳೆಯುತ್ತಿದೆ?"],
    baby: ["ನೀವು ಮಗುವನ್ನು ತುಂಬಾ ಕಾಳಜಿಯಿಂದ ನೋಡಿಕೊಳ್ಳುತ್ತಿದ್ದೀರಿ. ನೀವು ಸ್ವತಃ ಹೇಗಿದ್ದೀರಿ?"],
    alone: ["ಒಂಟಿತನ ಅನಿಸುವುದು ನಿಜಕ್ಕೂ ಕಷ್ಟ. ಈ ವಾರ ಮಾತನಾಡಲು ಯಾರಾದರೂ ಇದ್ದಾರಾ — ಕುಟುಂಬ, ಸ್ನೇಹಿತರು ಅಥವಾ ನಿಮ್ಮ ಆಶಾ ಅಕ್ಕ?"],
    tired: ["ಆಯಾಸ ಅನಿಸುವುದು ಸಹಜ. ಇಂದು ಯಾವ ಸಣ್ಣ ವಿಷಯ ಸ್ವಲ್ಪ ಸಹಾಯ ಮಾಡಿತು?"],
    anxious: ["ಈ ವಾರಗಳಲ್ಲಿ ಚಿಂತೆ ಹೆಚ್ಚಾಗಬಹುದು. ಯಾವುದರ ಬಗ್ಗೆ ಹೆಚ್ಚು ಯೋಚನೆ ಆಗುತ್ತಿದೆ?"],
    good: ["ಕೇಳಿ ತುಂಬಾ ಖುಷಿಯಾಯಿತು. ಇಂದು ಏನು ಚೆನ್ನಾಗಿತ್ತು?"],
    default: ["ಹಂಚಿಕೊಂಡಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು. ಇಂದು ಒಟ್ಟಾರೆ ಹೇಗಿತ್ತು?"],
  },
};

const TOPICS: [Topic, RegExp][] = [
  ["sleep", /sleep|slept|night|awake|neend|नींद|रात|ನಿದ್ದೆ|nidde|raatri/i],
  ["alone", /alone|lonely|nobody|no one|akeli|अकेल|ಒಂಟಿ|onti/i],
  ["anxious", /worr|anxious|scared|afraid|panic|tension|chinta|darr|डर|चिंता|ಚಿಂತೆ|ಭಯ|bhaya/i],
  ["tired", /tired|exhaust|drained|thak|थक|ಆಯಾಸ|ayasa|sustu/i],
  ["good", /good|better|happy|fine|okay|accha|acha|अच्छा|ಚೆನ್ನಾಗಿ|chennagi|khushi/i],
  ["baby", /baby|feed|feeding|bacch|बच्च|ಮಗು|magu/i],
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export class MockProvider implements LLMProvider {
  readonly name = "mock";

  async companionReply(history: ChatTurn[], ctx: CompanionContext): Promise<string> {
    const last = [...history].reverse().find((t) => t.role === "user")?.content ?? "";
    const topic = TOPICS.find(([, re]) => re.test(last))?.[0] ?? "default";
    const pool = REPLIES[ctx.locale][topic];
    return pool[hash(last) % pool.length] ?? REPLIES[ctx.locale].default[0]!;
  }

  /** Offline judge = lexicon + a hopelessness heuristic (logged, not escalated). Errs toward crisis. */
  async judgeCrisis(text: string): Promise<JudgeVerdict> {
    const lex = detectLexicon(text);
    if (lex.length) return { crisis: true, confidence: 0.9, reason: `mock: lexicon ${lex.map((h) => h.category).join(",")}` };
    const broad = /\b(hopeless|no way out|trapped|give up on everything|can'?t cope|empty inside|numb|worthless)\b|बेकार|ಹತಾಶ/i.test(text);
    return {
      crisis: false,
      confidence: broad ? 0.4 : 0.1,
      reason: broad ? "mock: hopelessness without harm language (risk model handles)" : "mock: no crisis signal",
    };
  }
}
