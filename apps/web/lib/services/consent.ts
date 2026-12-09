/** Versioned consent: REAL (/api/mothers/:id/consent). */
import type { ConsentScopes } from "@mindmom/shared";
import { api } from "./http";

export interface ConsentRecord {
  id: string;
  version: string;
  scopes: ConsentScopes;
  grantedAt: string;
  revokedAt: string | null;
}

export const getConsent = (id: string) => api<{ current: ConsentScopes & { version: string | null }; history: ConsentRecord[] }>(`/api/mothers/${id}/consent`);
export const updateConsent = (id: string, scopes: ConsentScopes) => api(`/api/mothers/${id}/consent`, { method: "PUT", json: scopes });
