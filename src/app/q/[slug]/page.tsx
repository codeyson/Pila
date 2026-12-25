import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import { io } from "next/cache";
import { Brand, BellIcon } from "@/components/icons";
import { LangToggle } from "@/components/lang-toggle";
import { LineView } from "@/components/line-view";
import { ShopName } from "@/components/shop-name";
import { customerText, waitText } from "@/i18n/customer";
import { getLang } from "@/i18n/server";
import { getQueue } from "@/queue/server";
import { TAGLINE } from "@/lib/brand";
import { businessForPage } from "@/lib/current-slug";
import { SMS_ON } from "@/lib/sms";
import { joinQueue } from "./actions";
import { JoinForm, ResumeTicket } from "./join-client";

// The page the Join QR opens. Joining is a button, not the page load itself,
// so link previews and double scans don't create Tickets.
export const metadata: Metadata = { title: "Get a number" };

export default function JoinPage({ params }: PageProps<"/q/[slug]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Join params={params} />
    </Suspense>
  );
}

async function Join({ params }: { params: PageProps<"/q/[slug]">["params"] }) {
  const { slug } = await params;
  await io(); // Queue reads use the current time, so render per request.
  const lang = await getLang();
  const t = customerText(lang);
  const business = await businessForPage(slug, (s) => `/q/${s}`);
  const status = await getQueue().getQueueStatus(business.slug);
  const askPhone = SMS_ON && (await getQueue().canText(business.slug));

  const header = (
    <>
      <ResumeTicket slug={business.slug} timezone={business.timezone} />
      <div className="topbar">
        <Brand />
        <LangToggle lang={lang} label={t.language} />
      </div>
      <ShopName name={business.name} />
    </>
  );

  if (status && !status.isOpen) {
    return (
      <div lang={lang} className="stack">
        {header}
        <section className="ticket" data-tone="done">
          <div className="ticket-body">
            <p className="status">{t.closedTitle}</p>
          </div>
        </section>
        <p className="lead">{t.closedLead}</p>
      </div>
    );
  }

  return (
    <div lang={lang} className="stack">
      {header}
      <div className={status && status.waitingCount > 0 ? "pair" : "stack"}>
        {status && status.waitingCount > 0 ? (
          <section className="shop-now">
            <dl className="stats">
              <div className="stat">
                <dt className="label">{t.waiting}</dt>
                <dd>{status.waitingCount}</dd>
              </div>
              {status.waitMinutes !== null && (
                <div className="stat">
                  <dt className="label">{t.joinWait}</dt>
                  <dd className="cell-words">{waitText(t, status.waitMinutes)}</dd>
                </div>
              )}
            </dl>
            <LineView
              serving={status.nowServing}
              ahead={status.upNext.slice(0, 4)}
              more={status.waitingCount - Math.min(4, status.upNext.length)}
            />
          </section>
        ) : (
          <p className="badge badge-open badge-fit">{t.nobodyWaiting}</p>
        )}
        <div className="stack">
          <p className="lead">{t.joinLead}</p>
          <JoinForm lang={lang} askPhone={askPhone} action={joinQueue.bind(null, business.slug)} />
          <p className="hint">
            <BellIcon />
            {t.joinHint}
          </p>
          <p className="tagline">{TAGLINE}</p>
        </div>
      </div>
    </div>
  );
}
