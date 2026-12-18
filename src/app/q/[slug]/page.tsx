import { Suspense } from "react";
import { io } from "next/cache";
import { Brand, BellIcon } from "@/components/icons";
import { LangToggle } from "@/components/lang-toggle";
import { customerText } from "@/i18n/customer";
import { getLang } from "@/i18n/server";
import { getQueue } from "@/queue/server";
import { businessForPage } from "@/lib/current-slug";
import { joinQueue } from "./actions";
import { JoinForm, ResumeTicket } from "./join-client";

// The page the Join QR opens. Joining is a button, not the page load itself,
// so link previews and double scans don't create Tickets.
export default function JoinPage({ params }: PageProps<"/q/[slug]">) {
  return (
    <Suspense fallback={null}>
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

  const header = (
    <>
      <ResumeTicket slug={business.slug} timezone={business.timezone} />
      <div className="topbar">
        <Brand />
        <LangToggle lang={lang} label={t.language} />
      </div>
      <h1 className="business">{business.name}</h1>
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
      <p className="lead">{t.joinLead}</p>
      <JoinForm lang={lang} action={joinQueue.bind(null, business.slug)} />
      <p className="hint">
        <BellIcon />
        {t.joinHint}
      </p>
    </div>
  );
}
