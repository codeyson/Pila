import { getQueue } from "@/queue/server";
import { currentSlug } from "@/lib/current-slug";

// The Now-serving display polls this. It's public: it shows what's on the TV anyway.
export async function GET(_request: Request, ctx: RouteContext<"/api/display/[slug]">) {
  // A TV left open across a Slug rename keeps polling its old Slug.
  const slug = await currentSlug((await ctx.params).slug);
  const status = slug ? await getQueue().getQueueStatus(slug) : null;
  if (!status) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
}
