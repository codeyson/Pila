import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { baseUrl } from "@/lib/base-url";
import { qrSvg } from "@/lib/qr";
import { getQueue } from "@/queue/server";
import { LiveDisplay } from "./live-display";

export default function DisplayPage({ params }: PageProps<"/display/[slug]">) {
  return (
    <Suspense fallback={null}>
      <Display params={params} />
    </Suspense>
  );
}

async function Display({ params }: { params: PageProps<"/display/[slug]">["params"] }) {
  const { slug } = await params;
  await io(); // Queue reads use the current time, so render per request.
  const status = await getQueue().getQueueStatus(slug);
  if (!status) notFound();
  const joinUrl = `${await baseUrl()}/q/${slug}`;
  return <LiveDisplay slug={slug} initial={status} qr={await qrSvg(joinUrl)} joinUrl={joinUrl} />;
}
