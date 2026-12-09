/**
 * Prototype auth: HMAC-signed session cookie carrying { uid, role, motherId? }.
 * NOT production identity — in production this is replaced by the hospital IdP
 * (OIDC) for staff and phone-OTP / ABHA login for mothers. The RBAC matrix
 * below is the part that carries over.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Role } from "@mindmom/shared";

export const SESSION_COOKIE = "mm_session";

export interface Session {
  uid: string;
  role: Role;
  motherId?: string;
  name?: string;
}

export type Permission =
  | "mother:self"
  | "mother:read_any"
  | "mother:read_assigned"
  | "alert:read"
  | "alert:act"
  | "snippet:read"
  | "fhir:export"
  | "cohort:read"
  | "audit:read"
  | "asha:assist";

export const RBAC: Record<Role, Permission[]> = {
  mother: ["mother:self"],
  asha: ["mother:read_assigned", "asha:assist"],
  counselor: ["mother:read_any", "alert:read", "alert:act", "snippet:read"],
  clinician: ["mother:read_any", "alert:read", "alert:act", "snippet:read", "fhir:export", "cohort:read"],
  admin: ["cohort:read", "audit:read", "fhir:export"],
  /** Trusted family member: no clinical permissions at all. Only family-scoped endpoints (support requests) admit this role. */
  family: [],
};

export function can(s: Session | null, p: Permission): boolean {
  return !!s && RBAC[s.role].includes(p);
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

export function signSession(s: Session): string {
  const body = Buffer.from(JSON.stringify(s)).toString("base64url");
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function verifySession(token: string | undefined | null): Session | null {
  if (!token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
  } catch {
    return null;
  }
}
