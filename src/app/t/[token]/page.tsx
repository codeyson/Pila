import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Brand, BookmarkIcon } from "@/components/icons";
import { getQueue } from "@/queue/server";
import { LiveTicket } from "./live-ticket";
import { RememberTicket } from "./remember-client";

export default function TicketPage({ params }: PageProps<"/t/[token]">) {
  return (
    <Suspense fallback={<p className="lead">Loading your ticket…</p>}>
      <Ticket params={params} />
    </Suspense>
  );
}

async function Ticket({ params }: { params: PageProps<"/t/[token]">["params"] }) {
  const { token } = await params;
  const ticket = await getQueue().getTicket(token);
  if (!ticket) notFound();

  return (
    <>
      <RememberTicket slug={ticket.businessSlug} token={token} day={ticket.day} />
      <Brand />
      <h1 className="business">{ticket.businessName}</h1>
      <LiveTicket token={token} initial={ticket} />
      <p className="hint">
        <BookmarkIcon />
        You can close this page. Scan the QR code again or open this link to come back to your
        ticket.
      </p>
    </>
  );
}
