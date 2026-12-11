import type { NextRequest } from "next/server";
import { BEAT, CODE, ID } from "@/party/protocol";
import { exists, isGuest, isHost, join, kick, openGuest, openHost, say, type Send, show } from "@/party/rooms";

/** A message is small: a view is a question and its answers. */
const MAX_BODY = 16_000;

const encoder = new TextEncoder();
const no = (status: number, error: string) => Response.json({ error }, { status });

/** A stream of server-sent events, open until the page goes. */
function events(request: NextRequest, open: (send: Send) => () => void) {
  let close = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const push = (text: string) => {
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          close();
        }
      };
      const leave = open((data) => push(`data: ${data}\n\n`));
      // Every so often, or a proxy closes a stream that stays quiet; the phones listen for it too.
      const beat = setInterval(() => push("event: beat\ndata: \n\n"), BEAT);
      let closed = false;
      close = () => {
        if (closed) return;
        closed = true;
        clearInterval(beat);
        leave();
        try {
          controller.close();
        } catch {}
      };
      request.signal.addEventListener("abort", close);
      push("retry: 2000\n\n");
    },
    cancel: () => close(),
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

/**
 * ?key=...: the computer's stream. ?id=...: a phone's, once it has given its name.
 * ?id=...&check: whether that phone can come in, without a stream.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/room/[code]">) {
  const { code } = await ctx.params;
  const params = request.nextUrl.searchParams;
  const key = params.get("key");
  const id = params.get("id");
  if (!CODE.test(code) || !exists(code)) return no(404, "missing");
  if (params.has("check")) return Response.json({ joined: !!id && isGuest(code, id) });
  if (key !== null) {
    if (!isHost(code, key)) return no(403, "key");
    return events(request, (send) => openHost(code, send));
  }
  if (id === null || !isGuest(code, id)) return no(403, "name");
  return events(request, (send) => openGuest(code, id, send));
}

/**
 * From the computer: { key, view } shows something new on every phone, { key, kick } leaves a player out.
 * From a phone: { id, name } joins, { id, says } answers, { id, leave } leaves.
 */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/room/[code]">) {
  const { code } = await ctx.params;
  if (!CODE.test(code) || !exists(code)) return no(404, "missing");
  const text = await request.text();
  if (text.length > MAX_BODY) return no(413, "big");
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return no(400, "json");
  }
  if (typeof body.key === "string") {
    if (!isHost(code, body.key)) return no(403, "key");
    if (typeof body.kick === "string") kick(code, body.kick);
    else if (body.view && typeof body.view === "object") show(code, JSON.stringify(body.view));
    else return no(400, "what");
    return new Response(null, { status: 204 });
  }
  if (typeof body.id !== "string" || !ID.test(body.id)) return no(400, "id");
  if (body.leave === true) {
    kick(code, body.id);
    return new Response(null, { status: 204 });
  }
  if (typeof body.name === "string") {
    const joined = join(code, body.id, body.name);
    return joined === "ok" ? new Response(null, { status: 204 }) : no(409, joined);
  }
  if (body.says && typeof body.says === "object")
    return say(code, body.id, body.says) ? new Response(null, { status: 204 }) : no(403, "name");
  return no(400, "what");
}
