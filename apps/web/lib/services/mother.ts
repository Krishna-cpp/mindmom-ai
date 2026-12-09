/** Mother profile/trends (no scores, by design): REAL (GET /api/mothers/:id, mother view). */
import { api } from "./http";
import type { ConsentScopes } from "@mindmom/shared";

export interface MotherDay {
  at: string;
  mood: number | null;
  sleep: number | null;
  energy: number | null;
  mode: string;
}
export interface MotherView {
  id: string;
  pseudoId?: string;
  name: string | null;
  locale: "en" | "hi" | "kn";
  deliveryDate: string;
  days: MotherDay[];
  lastEpdsAt: string | null;
  consent: ConsentScopes & { version: string | null };
}
export const getMother = (id: string) => api<MotherView>(`/api/mothers/${encodeURIComponent(id)}`);
export const deleteMyData = (id: string) => api<{ ok: true }>(`/api/mothers/${id}`, { method: "DELETE" });
