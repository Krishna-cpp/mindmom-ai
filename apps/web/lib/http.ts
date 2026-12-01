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

/** Mother may access only herself; staff need the given permission. */
export function canAccessMother(s: Session | null, motherId: string, staffPerm: Permission = "mother:read_any"): boolean {
  if (!s) return false;
  if (s.role === "mother") return s.motherId === motherId;
  if (s.role === "asha") return can(s, "mother:read_assigned"); // assignment checked by caller where needed
  return can(s, staffPerm);
}
