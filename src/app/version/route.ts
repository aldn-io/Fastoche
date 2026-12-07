import { connection } from "next/server";

/** Which build is live. The values are set on the container at deploy time, so read them per request. */
export async function GET() {
  await connection();
  return Response.json(
    {
      image: process.env.APP_IMAGE ?? null,
      commit: process.env.APP_COMMIT ?? null,
      deployedAt: process.env.APP_DEPLOYED_AT ?? null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
