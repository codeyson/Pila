import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getQueue } from "@/queue/server";
import type { TicketView } from "@/queue/queue";
import { RememberTicket } from "./remember-client";

export default function TicketPage({ params }: PageProps<"/t/[token]">) {
  return (
    <Suspense fallback={<p className="muted">Loading your ticket…</p>}>
      <Ticket params={params} />
    </Suspense>
  );
}

const statusText: Record<TicketView["status"], string> = {
  waiting: "You're in line. You can leave and come back.",
  called: "It's your turn! Please go to the counter.",
  served: "You've been served. Thank you!",
  skipped: "You were skipped. Go back to the counter now.",
  expired: "This ticket has expired. Scan the QR code to get a new number.",
  left: "You left the line.",
};

async function Ticket({ params }: { params: PageProps<"/t/[token]">["params"] }) {
  const { token } = await params;
  const ticket = await getQueue().getTicket(token);
  if (!ticket) notFound();

  return (
    <>
      <RememberTicket slug={ticket.businessSlug} token={token} day={ticket.day} />
      <p className="brand">Pila</p>
      <h1 className="business">{ticket.businessName}</h1>
      <section className="card">
        <p className="label">Your number</p>
        <p className="number">{ticket.number}</p>
      </section>
      <p className="notice">{statusText[ticket.status]}</p>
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
      <p className="notice">Bookmark this page or keep it open to check your place.</p>
    </>
  );
}
