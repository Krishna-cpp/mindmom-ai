/**
 * Append-only, hash-chained audit log.
 * Each row's hash = sha256(prevHash | canonical row). Tampering with any row
 * breaks every later hash; verifyChain() detects it. The DB additionally
 * blocks UPDATE/DELETE via trigger (prisma/sql/audit_append_only.sql).
 * Never store PII here: motherRef is the pseudonymous id.
 */
import { createHash } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../db";

export interface AuditEntry {
  actorId: string;
  role: string;
  action: string;
  entity: string;
  entityId: string;
  motherRef?: string | null;
  meta?: Record<string, unknown>;
}

const GENESIS = "0".repeat(64);

/** Key-sorted JSON: JSONB does not preserve key order, so hashing must not depend on it. */
export function stableStringify(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v ?? null);
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(o[k])}`)
    .join(",")}}`;
}

function canonical(e: AuditEntry, at: Date): string {
  return stableStringify([at.toISOString(), e.actorId, e.role, e.action, e.entity, e.entityId, e.motherRef ?? null, e.meta ?? null]);
}

export function chainHash(prev: string, e: AuditEntry, at: Date): string {
  return createHash("sha256").update(prev).update("|").update(canonical(e, at)).digest("hex");
}

type Tx = Prisma.TransactionClient | PrismaClient;

export async function audit(e: AuditEntry, tx: Tx = prisma): Promise<void> {
  // Serialise writers so the chain stays linear (advisory lock scoped to the tx).
  const run = async (t: Prisma.TransactionClient) => {
    await t.$executeRawUnsafe("SELECT pg_advisory_xact_lock(424242)");
    const last = await t.auditLog.findFirst({ orderBy: { id: "desc" }, select: { hash: true } });
    const at = new Date();
    const hashPrev = last?.hash ?? GENESIS;
    await t.auditLog.create({
      data: {
        at,
        actorId: e.actorId,
        role: e.role,
        action: e.action,
        entity: e.entity,
        entityId: e.entityId,
        motherRef: e.motherRef ?? null,
        meta: (e.meta ?? undefined) as Prisma.InputJsonValue | undefined,
        hashPrev,
        hash: chainHash(hashPrev, e, at),
      },
    });
  };
  if ("$transaction" in tx) await (tx as PrismaClient).$transaction(run);
  else await run(tx as Prisma.TransactionClient);
}

export async function verifyChain(): Promise<{ ok: boolean; checked: number; brokenAt?: string }> {
  const rows = await prisma.auditLog.findMany({ orderBy: { id: "asc" } });
  let prev = GENESIS;
  for (const r of rows) {
    const e: AuditEntry = {
      actorId: r.actorId,
      role: r.role,
      action: r.action,
      entity: r.entity,
      entityId: r.entityId,
      motherRef: r.motherRef,
      meta: (r.meta as Record<string, unknown> | null) ?? undefined,
    };
    if (r.hashPrev !== prev || chainHash(prev, e, r.at) !== r.hash) return { ok: false, checked: rows.length, brokenAt: r.id.toString() };
    prev = r.hash;
  }
  return { ok: true, checked: rows.length };
}
