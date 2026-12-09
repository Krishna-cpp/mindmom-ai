import { json, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);

/** Family dashboard (family role only): first names + family-directed support requests. Nothing clinical. */
export async function GET() {
  return send(await care.familyOverview(await getSession()));
}
