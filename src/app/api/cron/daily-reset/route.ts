import { getQueue } from "@/queue/server";

// Run just after midnight Manila time (vercel.json). Ticket pages already
// show yesterday's Tickets as expired; this makes the database agree.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET is not set" }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const expired = await getQueue().expireLeftoverTickets();
  return Response.json({ expired });
}
