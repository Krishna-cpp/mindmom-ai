/**
 * Per-day personal-baseline drift series for the clinician timeline, from the ML service
 * (BOCPD + CUSUM over rolling z-scores). Returns { available:false } if ML is down so the
 * UI can fall back to client-side baseline bands.
 */
import { json, error, getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { buildScoreRequest } from "@/lib/services/scoring";
import { driftSeries } from "@/lib/ml/client";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  if (!can(s, "mother:read_any")) return error(403, "forbidden");
  try {
    const req = await buildScoreRequest(id);
    const series = await driftSeries(req);
    return json(series ? { available: true, ...series } : { available: false });
  } catch {
    return error(404, "not_found");
  }
}
