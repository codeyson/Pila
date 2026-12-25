import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Brand } from "@/components/icons";
import { LangToggle } from "@/components/lang-toggle";
import { ShopName } from "@/components/shop-name";
import { customerText } from "@/i18n/customer";
import { getLang } from "@/i18n/server";
import { currentOwnerBusiness } from "@/owner/server";
import { getQueue } from "@/queue/server";
import { LiveTicket } from "./live-ticket";
import { RememberTicket } from "./remember-client";

// The manifest has no start_url on purpose: an iPhone then saves this Ticket's own address to the
// Home Screen, and only a page opened from there may send alerts.
export const metadata: Metadata = { title: "Your ticket", manifest: "/ticket.webmanifest" };

export default function TicketPage({ params }: PageProps<"/t/[token]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Ticket params={params} />
    </Suspense>
  );
}

async function Ticket({ params }: { params: PageProps<"/t/[token]">["params"] }) {
  const { token } = await params;
  await io(); // Queue reads use the current time, so render per request.
  const lang = await getLang();
  const t = customerText(lang);
  const ticket = await getQueue().getTicket(token);
  if (!ticket) notFound();
  const isOwner = (await currentOwnerBusiness()) === ticket.businessSlug;

  return (
    <div lang={lang} className="stack">
      <RememberTicket slug={ticket.businessSlug} token={token} day={ticket.day} />
      <div className="topbar">
        <Brand />
        <LangToggle lang={lang} label={t.language} />
      </div>
      <ShopName name={ticket.businessName} />
      <LiveTicket token={token} initial={ticket} lang={lang} isOwner={isOwner} />
    </div>
  );
}
