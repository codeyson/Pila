import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import { notFound, redirect } from "next/navigation";
import { io } from "next/cache";
import { baseUrl } from "@/lib/base-url";
import { qrSvg } from "@/lib/qr";
import { currentOwnerBusiness } from "@/owner/server";
import { getQueue } from "@/queue/server";
import { BackLink } from "@/components/back-link";
import { ShopName } from "@/components/shop-name";
import { BRAND, TAGLINE } from "@/lib/brand";
import { KapilaFigure, PilotMark } from "@/kapila/figure";
import { PrintButton } from "../../forms";

export const metadata: Metadata = { title: "QR poster" };

export default function QrPosterPage({ params }: PageProps<"/owner/[slug]/qr">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <QrPoster params={params} />
    </Suspense>
  );
}

async function QrPoster({ params }: { params: PageProps<"/owner/[slug]/qr">["params"] }) {
  const { slug } = await params;
  await io(); // Marking the poster opened uses the current time, so render per request.
  if ((await currentOwnerBusiness()) !== slug) redirect("/owner");
  const business = await getQueue().findBusiness(slug);
  if (!business) notFound();
  await getQueue().markPosterOpened(slug); // A Get started step.
  const joinUrl = `${await baseUrl()}/q/${slug}`;
  const svg = await qrSvg(joinUrl, "#000000");

  return (
    <div className="poster">
      <BackLink href={`/owner/${encodeURIComponent(slug)}`} label="Dashboard" className="no-print" />
      <div className="poster-sheet">
        <header>
          <ShopName name={business.name} className="poster-business" />
          <p className="poster-title">Don&apos;t stand in line. Scan, then wait anywhere.</p>
          <p className="poster-title-tl">Huwag nang tumayo sa pila. I-scan, tapos maghintay kahit saan.</p>
        </header>
        <div className="poster-scan">
          {/* The SVG comes from our own QR generator, not from user input. */}
          <div className="poster-qr" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="poster-url">{joinUrl.replace(/^https?:\/\//, "")}</p>
        </div>
        <ol className="poster-steps">
          <li>
            <strong>Scan</strong> with your phone camera
          </li>
          <li>
            <strong>Tap</strong> &ldquo;Get my number&rdquo;
          </li>
          <li>
            <strong>Wait</strong> anywhere until your turn
          </li>
        </ol>
        <div className="poster-line" aria-hidden="true">
          {[2, 1, 5, 6, 8, 11].map((n) => (
            <KapilaFigure key={n} number={n} />
          ))}
        </div>
        <footer>
          <p className="poster-brand">
            <PilotMark />
            {BRAND}
          </p>
          <p>
            <strong>{TAGLINE}</strong> No phone? Ask the staff for a number.
          </p>
        </footer>
      </div>
      <PrintButton />
    </div>
  );
}
