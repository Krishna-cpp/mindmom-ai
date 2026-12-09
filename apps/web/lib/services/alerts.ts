/** Clinician alerts + actions: REAL (/api/alerts, /api/alerts/:id/actions, SSE /api/live). */
import { api } from "./http";

export const listAlerts = (status: "active" | "all" = "active") => api<{ alerts: unknown[] }>(`/api/alerts?status=${status}`);
export const act = (alertId: string, type: string, note?: string, scheduledFor?: string) =>
  api(`/api/alerts/${alertId}/actions`, { method: "POST", json: { type, note, scheduledFor } });
export function subscribeLive(onEvent: (e: { type: string } & Record<string, unknown>) => void) {
  const es = new EventSource("/api/live");
  es.onmessage = (m) => {
    try {
      onEvent(JSON.parse(m.data));
    } catch {
      /* ignore */
    }
  };
  return () => es.close();
}
