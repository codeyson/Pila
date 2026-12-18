import { getQueue } from "@/queue/server";
import { currentSlug } from "@/lib/current-slug";
import { isStaffOf } from "@/staff/server";

// The Staff screen polls this. Only signed-in Staff of the Business may read it.
export async function GET(_request: Request, ctx: RouteContext<"/api/staff/[slug]/status">) {
  // A Staff phone left open across a Slug rename keeps polling its old Slug.
  const slug = await currentSlug((await ctx.params).slug);
  if (!slug || !(await isStaffOf(slug))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const status = await getQueue().getQueueStatus(slug);
  if (!status) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
}
