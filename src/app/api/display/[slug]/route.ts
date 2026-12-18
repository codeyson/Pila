import { getQueue } from "@/queue/server";

// The Now-serving display polls this. It's public: it shows what's on the TV anyway.
export async function GET(_request: Request, ctx: RouteContext<"/api/display/[slug]">) {
  const { slug } = await ctx.params;
  const status = await getQueue().getQueueStatus(slug);
  if (!status) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
}
