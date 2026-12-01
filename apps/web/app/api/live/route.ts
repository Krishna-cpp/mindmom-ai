/** Server-Sent Events stream for the clinician console and demo room. Staff only. */
import { getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { subscribe } from "@/lib/live/bus";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const s = await getSession();
  if (!can(s, "alert:read")) return new Response("forbidden", { status: 403 });
  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown, event?: string) =>
        controller.enqueue(enc.encode(`${event ? `event: ${event}\n` : ""}data: ${JSON.stringify(data)}\n\n`));
      send({ type: "hello", at: new Date().toISOString() }, "hello");
      const unsub = subscribe((e) => send(e));
      const ping = setInterval(() => controller.enqueue(enc.encode(`: ping\n\n`)), 15_000);
      cleanup = () => {
        unsub();
        clearInterval(ping);
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          /* closed */
        }
      });
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" },
  });
}
