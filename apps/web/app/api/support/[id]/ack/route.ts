import { json, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);
type Ctx = { params: Promise<{ id: string }> };

export async function POST(_: Request, { params }: Ctx) {
  return send(await care.acknowledgeSupportRequest(await getSession(), (await params).id));
}
