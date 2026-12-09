/** Weekly EPDS: REAL (/api/epds). Item 10 > 0 → crisis flow (decided on-device first, and server-side). */
import { sendOrQueue } from "../offline/queue";
import { assessEpds } from "../safety";

export async function submitEpds(motherId: string, items: number[], locale: "en" | "hi" | "kn") {
  const crisis = assessEpds(items).crisis;
  const res = await sendOrQueue("/api/epds", { motherId, at: new Date().toISOString(), items, locale }, "Weekly screening");
  return { crisis, queued: res.queued };
}
