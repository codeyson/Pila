import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Brand, BellIcon } from "@/components/icons";
import { LangToggle } from "@/components/lang-toggle";
import { customerText } from "@/i18n/customer";
import { getLang } from "@/i18n/server";
import { getQueue } from "@/queue/server";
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
  const queue = getQueue();
  const business = await queue.findBusiness(slug);
  if (!business) notFound();
  const status = await queue.getQueueStatus(slug);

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
        <section className="card" data-tone="done">
          <p className="status">{t.closedTitle}</p>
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
