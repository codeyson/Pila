import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { baseUrl } from "@/lib/base-url";
import { qrSvg } from "@/lib/qr";
import { getQueue } from "@/queue/server";
import { businessForPage } from "@/lib/current-slug";
import { currentOwnerBusiness } from "@/owner/server";
import { LiveDisplay } from "./live-display";

export const metadata: Metadata = { title: "TV display" };

export default function DisplayPage({ params }: PageProps<"/display/[slug]">) {
  return (
    <Suspense fallback={<div className="tv" />}>
      <Display params={params} />
    </Suspense>
  );
}

async function Display({ params }: { params: PageProps<"/display/[slug]">["params"] }) {
  const { slug: requested } = await params;
  await io(); // Queue reads use the current time, so render per request.
  const { slug } = await businessForPage(requested, (s) => `/display/${s}`);
  const status = await getQueue().getQueueStatus(slug);
  if (!status) notFound();
  const joinUrl = `${await baseUrl()}/q/${slug}`;
  // Only the signed-in Owner sees a way back; a TV in the shop shows nothing extra.
  const backHref = (await currentOwnerBusiness()) === slug ? `/owner/${slug}` : null;
  return <LiveDisplay slug={slug} initial={status} qr={await qrSvg(joinUrl)} joinUrl={joinUrl} backHref={backHref} />;
}
