/** Auth: demo role login is REAL (/api/auth/demo); credential sign-in / registration / forgot-password are MOCK. */
import { api, type DataSource } from "./http";
import { delay } from "./mock";

export type DemoRole = "mother" | "clinician" | "counselor" | "asha" | "family" | "admin";
export interface Session { uid: string; role: DemoRole; motherId?: string; name?: string }

export const source: Record<"demo" | "credentials", DataSource> = { demo: "real", credentials: "mock" };

export async function getSession(): Promise<Session | null> {
  return (await api<{ session: Session | null }>("/api/auth/demo")).session;
}
export async function demoLogin(role: DemoRole, opts: { motherId?: string; name?: string } = {}) {
  return api<{ ok: true }>("/api/auth/demo", { method: "POST", json: { role, ...opts } });
}
export async function logout() {
  await api("/api/auth/demo", { method: "DELETE" });
}
/** MOCK: no credential backend in the prototype. Validates input, then tells the UI to use demo access. */
export async function credentialSignIn(email: string, password: string): Promise<{ ok: false; reason: "invalid" | "demo-only" }> {
  await delay();
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return { ok: false, reason: "invalid" };
  return { ok: false, reason: "demo-only" };
}
export async function requestPasswordReset(email: string) {
  void email; // The mock sends no email.
  await delay();
  return { ok: true as const, simulated: true as const };
}
