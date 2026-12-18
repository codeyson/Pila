import { getQueue } from "@/queue/server";

// The Ticket page polls this for live updates. The token is the secret.
export async function GET(_request: Request, ctx: RouteContext<"/api/tickets/[token]">) {
  const { token } = await ctx.params;
  const ticket = await getQueue().getTicket(token);
  if (!ticket) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(ticket, { headers: { "Cache-Control": "no-store" } });
}
