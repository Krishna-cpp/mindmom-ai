/** Mother profile/trends (no scores, by design): REAL (GET /api/mothers/:id, mother view). */
import { api } from "./http";

export interface MotherView {
  id: string;
  name: string | null;
  locale: string;
  deliveryDate: string;
  days: Array<{ at: string; mood: number | null; sleep: number | null; energy: number | null; mode: string }>;
  lastEpdsAt: string | null;
  consent: Record<string, boolean | string | null>;
}
export const getMother = (id: string) => api<MotherView>(`/api/mothers/${id}`);
export const deleteMyData = (id: string) => api<{ ok: true }>(`/api/mothers/${id}`, { method: "DELETE" });
