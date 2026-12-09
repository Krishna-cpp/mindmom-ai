import { json, getSession } from "@/lib/http";
import * as care from "@/lib/care";

const send = (r: { status: number; body: unknown }) => json(r.body, r.status);
type Ctx = { params: Promise<{ id: string }> };

/** Mother revokes family access (immediate). */
export async function DELETE(_: Request, { params }: Ctx) {
  return send(await care.revokeFamily(await getSession(), (await params).id));
}
