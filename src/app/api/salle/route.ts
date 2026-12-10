import { create } from "@/party/rooms";

/** A new room, for a computer: its code for the phones, and its key to prove it is the one. */
export async function POST() {
  const room = create();
  if (!room) return Response.json({ error: "full" }, { status: 503 });
  return Response.json(room, { headers: { "Cache-Control": "no-store" } });
}
