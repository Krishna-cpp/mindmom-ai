/**
 * @mindmom/shared — the single source of truth for cross-service contracts.
 * Both the Next.js app and the Python ML service conform to these shapes
 * (Python mirrors them in services/ml/api/schemas.py). Change here first.
 */
import { z } from "zod";

// ---------- Roles & locales ----------
export const Role = z.enum(["mother", "asha", "counselor", "clinician", "admin", "family"]);
export type Role = z.infer<typeof Role>;
export const Locale = z.enum(["en", "hi", "kn"]);
export type Locale = z.infer<typeof Locale>;

// ---------- Consent ----------
export const ConsentScopes = z.object({
  questionnaire: z.boolean(),
  textJournal: z.boolean(),
  voiceFeatures: z.boolean(),
  transcripts: z.boolean(),
  wearable: z.boolean(),
  shareSnippets: z.boolean(),
  research: z.boolean(),
  trustedContact: z.boolean(),
});
export type ConsentScopes = z.infer<typeof ConsentScopes>;
export const CONSENT_VERSION = "2026-12-01.v1";

// ---------- Risk tiers ----------
export const RiskTier = z.enum(["low", "watch", "elevated", "urgent"]);
export type RiskTier = z.infer<typeof RiskTier>;
export const TIER_ORDER: Record<RiskTier, number> = { low: 0, watch: 1, elevated: 2, urgent: 3 };

// ---------- On-device voice prosody (only this leaves the phone) ----------
export const ProsodyFeatures = z.object({
  durationSec: z.number().nonnegative(),
  pitchMeanHz: z.number().nullable(),
  pitchStdHz: z.number().nullable(),
  pitchRangeSemitones: z.number().nullable(),
  voicedRatio: z.number().min(0).max(1),
  pauseRatio: z.number().min(0).max(1),
  speechRateProxy: z.number().nonnegative(), // energy-onsets per second
  energyMeanDb: z.number(),
  energyStdDb: z.number().nonnegative(),
  jitterProxy: z.number().nullable(),
  shimmerProxy: z.number().nullable(),
  spectralCentroidHz: z.number().nullable(),
  spectralFlatness: z.number().nullable(),
  mfccMean: z.array(z.number()).length(13).nullable(),
  extractorVersion: z.string(),
});
export type ProsodyFeatures = z.infer<typeof ProsodyFeatures>;

// ---------- Wearable (computed on-device from CSV) ----------
export const WearableFeatures = z.object({
  sleepHours: z.number().nullable(),
  sleepEfficiency: z.number().min(0).max(1).nullable(),
  restingHr: z.number().nullable(),
  hrvRmssd: z.number().nullable(),
  steps: z.number().nullable(),
});
export type WearableFeatures = z.infer<typeof WearableFeatures>;

// ---------- Check-ins ----------
export const MicroRating = z.number().int().min(1).max(5);
export const CheckInInput = z.object({
  motherId: z.string(),
  at: z.string().datetime(),
  mode: z.enum(["text", "voice", "asha"]),
  mood: MicroRating.optional(),
  sleep: MicroRating.optional(),
  energy: MicroRating.optional(),
  text: z.string().max(4000).optional(),
  transcript: z.string().max(4000).optional(),
  prosody: ProsodyFeatures.optional(),
  wearable: WearableFeatures.optional(),
  source: z.enum(["device", "asha"]).default("device"),
  clientId: z.string().optional(), // idempotency key for offline sync
});
export type CheckInInput = z.infer<typeof CheckInInput>;

// ---------- EPDS ----------
export const EpdsItems = z.array(z.number().int().min(0).max(3)).length(10);
export const EpdsInput = z.object({
  motherId: z.string(),
  at: z.string().datetime(),
  items: EpdsItems,
  locale: Locale,
});
export type EpdsInput = z.infer<typeof EpdsInput>;

// ---------- Safety ----------
export const SafetyDetector = z.enum(["epds_item10", "lexicon", "classifier", "llm_judge", "help_button"]);
export const SafetyResult = z.object({
  crisis: z.boolean(),
  firedBy: z.array(SafetyDetector),
  matches: z.array(z.string()),
  detail: z.record(z.unknown()).optional(),
});
export type SafetyResult = z.infer<typeof SafetyResult>;

// ---------- ML scoring ----------
export const Explanation = z.object({
  signal: z.enum(["epds", "anxiety", "mood", "sleep", "energy", "language", "voice", "wearable", "drift", "engagement"]),
  direction: z.enum(["raises", "lowers"]),
  weight: z.number(),
  text: z.string(), // plain language; never a raw feature name
});
export type Explanation = z.infer<typeof Explanation>;

export const DriftSignal = z.object({
  signal: z.string(),
  z: z.number(),
  cusum: z.number(),
  changePointProb: z.number().min(0).max(1),
  changePointAt: z.string().nullable(),
  sustainedDays: z.number().int(),
});
export const DriftState = z.object({
  drifting: z.boolean(),
  signals: z.array(DriftSignal),
  baselineDays: z.number().int(),
});
export type DriftState = z.infer<typeof DriftState>;

export const ScoreResponse = z.object({
  pseudoId: z.string(),
  probability: z.number().min(0).max(1),
  ciLow: z.number().min(0).max(1),
  ciHigh: z.number().min(0).max(1),
  tier: RiskTier,
  modelVersion: z.string(),
  explanations: z.array(Explanation),
  drift: DriftState,
  synthetic: z.literal(true).default(true), // honesty flag: trained on synthetic/proxy data
});
export type ScoreResponse = z.infer<typeof ScoreResponse>;

// ---------- Alerts / escalation ----------
export const AlertKind = z.enum(["hard_crisis", "elevated", "drift", "watch"]);
export type AlertKind = z.infer<typeof AlertKind>;
export const AlertStatus = z.enum(["open", "acknowledged", "reviewed", "escalated"]);
export const SLA_MINUTES: Record<AlertKind, number> = {
  hard_crisis: 15,
  elevated: 24 * 60,
  drift: 48 * 60,
  watch: 72 * 60,
};
export const ActionType = z.enum([
  "call", "refer_counselor", "refer_telemanas", "schedule_visit", "note", "mark_reviewed", "escalate", "acknowledge",
]);
export type ActionType = z.infer<typeof ActionType>;

// ---------- Realtime events (SSE) ----------
export const LiveEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("alert.created"), alertId: z.string(), motherId: z.string(), kind: AlertKind, at: z.string() }),
  z.object({ type: z.literal("alert.updated"), alertId: z.string(), status: AlertStatus, at: z.string() }),
  z.object({ type: z.literal("score.updated"), motherId: z.string(), tier: RiskTier, probability: z.number(), at: z.string() }),
  z.object({ type: z.literal("checkin.created"), motherId: z.string(), at: z.string() }),
  z.object({ type: z.literal("demo.tick"), day: z.number().int(), at: z.string() }),
]);
export type LiveEvent = z.infer<typeof LiveEvent>;

// ---------- Helplines ----------
export const Helpline = z.object({
  id: z.string(),
  name: z.string(),
  numbers: z.array(z.object({ display: z.string(), tel: z.string() })),
  description: z.string(),
  hours: z.string(),
  languages: z.array(z.string()),
  scope: z.enum(["crisis", "emergency", "support"]),
  source: z.string().url(),
});
export const HelplinesConfig = z.object({
  lastVerified: z.string(),
  verifiedBy: z.string(),
  country: z.string(),
  helplines: z.array(Helpline),
});
export type HelplinesConfig = z.infer<typeof HelplinesConfig>;
