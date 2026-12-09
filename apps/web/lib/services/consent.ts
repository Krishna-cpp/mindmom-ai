/** Versioned consent: REAL (/api/mothers/:id/consent). */
import type { ConsentScopes } from "@mindmom/shared";
import { api } from "./http";

export const getConsent = (id: string) => api<{ current: ConsentScopes & { version: string | null }; history: unknown[] }>(`/api/mothers/${id}/consent`);
export const updateConsent = (id: string, scopes: ConsentScopes) => api(`/api/mothers/${id}/consent`, { method: "PUT", json: scopes });
