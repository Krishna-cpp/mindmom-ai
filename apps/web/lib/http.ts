import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import type { ZodError } from "zod";
import { SESSION_COOKIE, can, verifySession, type Permission, type Session } from "./rbac";

export function json<T>(data: T, init?: number | ResponseInit) {
  return NextResponse.json(data, typeof init === "number" ? { status: init } : init);
}

export function error(status: number, message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

export function zodError(e: ZodError) {
  return error(400, "invalid_request", e.flatten());
}

export async function getSession(_req?: NextRequest): Promise<Session | null> {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

/**
 * Synchronous check: mother may access only herself; staff need the given permission.
 * ASHA access needs the DB (assignment) — use authorizeMother() from lib/access. Fails closed here.
 */
export function canAccessMother(s: Session | null, motherId: string, staffPerm: Permission = "mother:read_any"): boolean {
  if (!s) return false;
  if (s.role === "mother") return s.motherId === motherId;
  if (s.role === "asha") return false; // assignment requires lib/access authorizeMother()
  return can(s, staffPerm);
}
