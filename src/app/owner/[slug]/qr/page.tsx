import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { baseUrl } from "@/lib/base-url";
import { qrSvg } from "@/lib/qr";
import { currentOwnerBusiness } from "@/owner/server";
import { getQueue } from "@/queue/server";
import { BackLink } from "@/components/back-link";
import { TicketIcon } from "@/components/icons";
import { PrintButton } from "../../forms";

export default function QrPosterPage({ params }: PageProps<"/owner/[slug]/qr">) {
  return (
    <Suspense fallback={null}>
      <QrPoster params={params} />
    </Suspense>
  );
}

async function QrPoster({ params }: { params: PageProps<"/owner/[slug]/qr">["params"] }) {
  const { slug } = await params;
  if ((await currentOwnerBusiness()) !== slug) redirect("/owner");
  const business = await getQueue().findBusiness(slug);
  if (!business) notFound();
  await getQueue().markPosterOpened(slug); // A Get started step.
  const joinUrl = `${await baseUrl()}/q/${slug}`;
  const svg = await qrSvg(joinUrl, "#000000");

  return (
    <div className="poster">
      <BackLink href={`/owner/${encodeURIComponent(slug)}`} label="Dashboard" className="no-print" />
      <p className="poster-brand">
        <TicketIcon />
        Pila
      </p>
      <h1 className="poster-business">{business.name}</h1>
      <p className="poster-title">Skip the line. Scan to get a number.</p>
      <p className="poster-title-tl">Hindi na kailangang pumila. I-scan para kumuha ng numero.</p>
      {/* The SVG comes from our own QR generator, not from user input. */}
      <div className="poster-qr" dangerouslySetInnerHTML={{ __html: svg }} />
      <ol className="poster-steps">
        <li>Open your phone camera and point it at the code.</li>
        <li>Tap &ldquo;Get my number&rdquo;. No app needed.</li>
        <li>Wait anywhere. We&apos;ll tell you when it&apos;s almost your turn.</li>
      </ol>
      <p className="poster-url">{joinUrl.replace(/^https?:\/\//, "")}</p>
      <PrintButton />
    </div>
  );
}
