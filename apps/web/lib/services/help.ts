/** Urgent help: REAL (/api/help-now). Fails open for an unassigned ASHA (server-side). Queued when offline. */
import { sendOrQueue } from "../offline/queue";

export const requestUrgentHelp = (motherId: string) => sendOrQueue("/api/help-now", { motherId }, "Urgent help");
