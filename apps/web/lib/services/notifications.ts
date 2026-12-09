/** Notifications: staff count is REAL (open alerts); mother/family reminders are MOCK. */
import { api } from "./http";

export async function staffCount() {
  try {
    const r = await api<{ alerts: Array<{ status: string }> }>("/api/alerts?status=active");
    return r.alerts.filter((a) => a.status === "open").length;
  } catch {
    return 0;
  }
}
