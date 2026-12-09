/** Care coordination client (REAL: /api/support, /api/family, /api/followups, /api/appointments). Urgent help is lib/services/help.ts. */
import { api } from "./http";

export type SupportKind = "family" | "callback" | "asha";
export interface SupportItem { id: string; kind: SupportKind; status: "open" | "acknowledged"; createdAt: string; acknowledgedAt: string | null; mother: { id: string; firstName: string }; message: string | null }
export interface FamilyLinkItem { id: string; name: string; relation: string; active: boolean; createdAt: string; revokedAt: string | null }
export interface FollowUpItem { id: string; motherId: string; firstName: string; note: string; status: "open" | "done"; dueAt: string | null; createdAt: string; completedAt: string | null; completionNote: string | null; assignedTo: string; alertId: string | null }
export interface AppointmentItem { id: string; motherId: string; firstName: string; at: string; kind: "visit" | "call"; status: "scheduled" | "cancelled"; note: string | null }
export interface FamilyRequest { id: string; motherId: string; firstName: string; message: string | null; status: "open" | "acknowledged"; createdAt: string; acknowledgedAt: string | null }

export const sendSupportRequest = (kind: SupportKind, message: string) => api<{ id: string; crisis: boolean }>("/api/support", { method: "POST", json: { kind, message } });
export const listSupportRequests = () => api<{ requests: SupportItem[] }>("/api/support").then((r) => r.requests);
export const acknowledgeSupport = (id: string) => api<{ ok: true }>(`/api/support/${id}/ack`, { method: "POST" });

export const listFamilyLinks = () => api<{ links: FamilyLinkItem[] }>("/api/family/links").then((r) => r.links);
export const linkFamily = (relation?: string) => api<{ linkId: string }>("/api/family/links", { method: "POST", json: { relation } });
export const revokeFamily = (id: string) => api<{ ok: true }>(`/api/family/links/${id}`, { method: "DELETE" });
export const familyOverview = () => api<{ mothers: Array<{ id: string; firstName: string }>; requests: FamilyRequest[] }>("/api/family");

const q = (motherId?: string) => (motherId ? `?motherId=${encodeURIComponent(motherId)}` : "");
export const listFollowUps = (motherId?: string) => api<{ tasks: FollowUpItem[] }>(`/api/followups${q(motherId)}`).then((r) => r.tasks);
export const assignFollowUp = (input: { motherId: string; note: string; alertId?: string; dueAt?: string }) => api<{ id: string; assignedToId: string }>("/api/followups", { method: "POST", json: input });
export const completeFollowUp = (id: string, note: string) => api<{ ok: true }>(`/api/followups/${id}/complete`, { method: "POST", json: { note } });

export const listAppointments = (motherId?: string) => api<{ appointments: AppointmentItem[] }>(`/api/appointments${q(motherId)}`).then((r) => r.appointments);
export const scheduleAppointment = (input: { motherId: string; at: string; kind?: "visit" | "call"; note?: string }) => api<{ id: string }>("/api/appointments", { method: "POST", json: input });
export const updateAppointment = (id: string, input: { at?: string; status?: "scheduled" | "cancelled" }) => api<{ ok: true }>(`/api/appointments/${id}`, { method: "PATCH", json: input });
