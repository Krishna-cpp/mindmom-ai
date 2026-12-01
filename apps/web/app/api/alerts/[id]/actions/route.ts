/** Clinician/counselor actions on an alert. Every action is audited. */
import { z } from "zod";
import { ActionType } from "@mindmom/shared";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { json, error, zodError, getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { publish } from "@/lib/live/bus";

const Body = z.object({ type: ActionType, note: z.string().max(2000).optional(), scheduledFor: z.string().optional() });

const NEXT_STATUS: Partial<Record<z.infer<typeof ActionType>, "acknowledged" | "reviewed" | "escalated">> = {
  acknowledge: "acknowledged",
  call: "acknowledged",
  refer_counselor: "escalated",
  refer_telemanas: "escalated",
  escalate: "escalated",
  schedule_visit: "acknowledged",
  mark_reviewed: "reviewed",
};

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  if (!can(s, "alert:act")) return error(403, "forbidden");
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const alert = await prisma.alert.findUnique({ where: { id }, include: { mother: { select: { pseudoId: true } } } });
  if (!alert) return error(404, "not_found");

  const next = NEXT_STATUS[parsed.data.type];
  const action = await prisma.$transaction(async (tx) => {
    const a = await tx.action.create({
      data: {
        alertId: id,
        type: parsed.data.type,
        actorId: s!.uid,
        payload: { note: parsed.data.note ?? null, scheduledFor: parsed.data.scheduledFor ?? null } as Prisma.InputJsonValue,
      },
    });
    if (next) await tx.alert.update({ where: { id }, data: { status: next, reviewedAt: next === "reviewed" ? new Date() : undefined } });
    await audit({ actorId: s!.uid, role: s!.role, action: `alert.action.${parsed.data.type}`, entity: "Alert", entityId: id, motherRef: alert.mother.pseudoId }, tx);
    return a;
  });
  if (next) publish({ type: "alert.updated", alertId: id, status: next, at: new Date().toISOString() });
  return json({ ok: true, actionId: action.id, status: next ?? alert.status }, 201);
}
