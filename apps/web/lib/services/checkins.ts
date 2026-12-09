/** Check-ins + mood (mood maps onto the existing 1–5 micro-rating) are REAL (/api/checkins), offline-queued. */
import { sendOrQueue } from "../offline/queue";
import type { ProsodyFeatures } from "@mindmom/shared";

export interface CheckInPayload {
  motherId: string;
  mode: "text" | "voice";
  mood?: number;
  sleep?: number;
  energy?: number;
  text?: string;
  prosody?: ProsodyFeatures;
}
export async function submitCheckIn(p: CheckInPayload) {
  return sendOrQueue("/api/checkins", { ...p, at: new Date().toISOString(), source: "device" }, "Check-in");
}
/** Five mature, non-emoji mood states mapped onto the 1–5 micro-rating. */
export const MOOD_STATES = [
  { value: 1, key: "heavy", label: "Heavy" },
  { value: 2, key: "low", label: "Low" },
  { value: 3, key: "steady", label: "Steady" },
  { value: 4, key: "light", label: "Lighter" },
  { value: 5, key: "bright", label: "Bright" },
] as const;
