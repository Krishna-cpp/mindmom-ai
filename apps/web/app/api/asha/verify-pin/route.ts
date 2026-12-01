/**
 * ASHA mode, shared device: the mother unlocks her own record with a 4-digit PIN
 * before the ASHA can run an assisted check-in.
 *
 * - ASHA role required, and the mother must be assigned to this ASHA.
 * - Rate-limited: 5 wrong attempts per (ASHA, mother) lock the record for 5 minutes.
 * - Every attempt is audit-logged (pseudonymous motherRef, never the PIN).
 *
 * The PIN is a shared-device privacy screen, not an authentication factor. The
 * limiter is in-process (single-node prototype); production would use Redis.
 */
import { z } from "zod";
import { prisma } from "@/lib/db";
import { json, error, zodError, getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { verifyPin } from "@/lib/crypto";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const Body = z.object({ motherId: z.string().min(1), pin: z.string().regex(/^\d{4}$/) });

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 5 * 60_000;

interface Bucket {
  fails: number;
  first: number;
  lockedUntil: number;
}
const g = globalThis as unknown as { __mmPinLimiter?: Map<string, Bucket> };
const buckets = (g.__mmPinLimiter ??= new Map<string, Bucket>());

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "asha" || !can(s, "asha:assist")) return error(403, "forbidden");
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const { motherId, pin } = parsed.data;

  const key = `${s.uid}:${motherId}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (b && b.lockedUntil > now) {
    return json({ ok: false, locked: true, retryAfterSec: Math.ceil((b.lockedUntil - now) / 1000), attemptsLeft: 0 }, 429);
  }
  if (b && now - b.first > WINDOW_MS) buckets.delete(key);

  const m = await prisma.mother.findUnique({ where: { id: motherId }, select: { id: true, ashaId: true, pinHash: true, pseudoId: true } });
  if (!m || m.ashaId !== s.uid) return error(404, "not_found"); // don't reveal other ASHAs' mothers

  // No PIN set means nothing to unlock.
  const ok = m.pinHash ? verifyPin(pin, m.pinHash) : true;
  if (ok) {
    buckets.delete(key);
    await audit({ actorId: s.uid, role: s.role, action: "asha.pin.verified", entity: "Mother", entityId: m.id, motherRef: m.pseudoId });
    return json({ ok: true });
  }

  const cur = buckets.get(key) ?? { fails: 0, first: now, lockedUntil: 0 };
  cur.fails += 1;
  if (cur.fails >= MAX_ATTEMPTS) cur.lockedUntil = now + WINDOW_MS;
  buckets.set(key, cur);
  await audit({
    actorId: s.uid,
    role: s.role,
    action: cur.lockedUntil > now ? "asha.pin.locked" : "asha.pin.failed",
    entity: "Mother",
    entityId: m.id,
    motherRef: m.pseudoId,
    meta: { fails: cur.fails },
  });
  const locked = cur.lockedUntil > now;
  return json(
    { ok: false, locked, attemptsLeft: Math.max(0, MAX_ATTEMPTS - cur.fails), retryAfterSec: locked ? Math.ceil(WINDOW_MS / 1000) : 0 },
    locked ? 429 : 401,
  );
}
