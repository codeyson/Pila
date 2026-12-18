import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Brand, BookmarkIcon } from "@/components/icons";
import { getQueue } from "@/queue/server";
import type { TicketView } from "@/queue/queue";
import { RememberTicket } from "./remember-client";

export default function TicketPage({ params }: PageProps<"/t/[token]">) {
  return (
    <Suspense fallback={<p className="lead">Loading your ticket…</p>}>
      <Ticket params={params} />
    </Suspense>
  );
}

/** One contextual sentence for the Ticket's state; also what screen readers announce. */
function statusMessage(ticket: TicketView): string {
  switch (ticket.status) {
    case "waiting":
      if (ticket.peopleAhead === 0) return "You're next. Stay close to the counter.";
      return ticket.peopleAhead === 1
        ? "1 person is ahead of you."
        : `${ticket.peopleAhead} people are ahead of you.`;
    case "called":
      return "It's your turn! Please go to the counter.";
    case "skipped":
      return "You were skipped. Go back to the counter now.";
    case "served":
      return "You've been served. Thank you!";
    case "expired":
      return "This ticket has expired. Scan the QR code to get a new number.";
    case "left":
      return "You left the line.";
  }
}

const tone: Record<TicketView["status"], "normal" | "attention" | "done"> = {
  waiting: "normal",
  called: "attention",
  skipped: "attention",
  served: "done",
  expired: "done",
  left: "done",
};

async function Ticket({ params }: { params: PageProps<"/t/[token]">["params"] }) {
  const { token } = await params;
  const ticket = await getQueue().getTicket(token);
  if (!ticket) notFound();

  return (
    <>
      <RememberTicket slug={ticket.businessSlug} token={token} day={ticket.day} />
      <Brand />
      <h1 className="business">{ticket.businessName}</h1>
      <section className="card" data-tone={tone[ticket.status]} aria-label="Your ticket">
        <p className="label">Your number</p>
        <p className="number">{ticket.number}</p>
      </section>
      <p className="status" role="status" aria-atomic="true">
        {statusMessage(ticket)}
      </p>
      {ticket.status === "waiting" && (
        <div className="stats">
          <div className="stat">
            <span className="label">Now serving</span>
            <strong>{ticket.nowServing ?? "–"}</strong>
          </div>
          <div className="stat">
            <span className="label">Ahead of you</span>
            <strong>{ticket.peopleAhead}</strong>
          </div>
        </div>
      )}
      <p className="hint">
        <BookmarkIcon />
        You can close this page. Scan the QR code again or open this link to come back to your
        ticket.
      </p>
    </>
  );
}
