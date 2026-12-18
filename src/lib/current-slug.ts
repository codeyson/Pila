import "server-only";
import { notFound, redirect } from "next/navigation";
import { getQueue } from "@/queue/server";
import type { Business } from "@/queue/queue";

/**
 * Finds the Business for a page's Slug. An old Slug (from before a rename)
 * redirects to the same page at the current Slug, so old QR posters, Staff
 * links and TV displays keep working. An unknown Slug is a 404.
 */
export async function businessForPage(slug: string, pageFor: (currentSlug: string) => string): Promise<Business> {
  const business = await getQueue().findBusiness(slug);
  if (!business) notFound();
  if (business.slug !== slug) redirect(pageFor(encodeURIComponent(business.slug)));
  return business;
}

/** For polling API routes: the current Slug for a Slug or an old one, or null. */
export async function currentSlug(slug: string): Promise<string | null> {
  return (await getQueue().findBusiness(slug))?.slug ?? null;
}
