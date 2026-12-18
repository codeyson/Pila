"use client";

import { useEffect, useRef } from "react";
import type { TicketView } from "@/queue/queue";
import { usePoll } from "@/lib/use-poll";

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

const finished = new Set<TicketView["status"]>(["served", "expired", "left"]);

export function LiveTicket({ token, initial }: { token: string; initial: TicketView }) {
  const [ticket] = usePoll<TicketView>(
    `/api/tickets/${encodeURIComponent(token)}`,
    initial,
    finished.has(initial.status) ? 60_000 : 3000,
  );

  // Buzz the phone once when the Ticket is called.
  const lastStatus = useRef(ticket.status);
  useEffect(() => {
    if (ticket.status === "called" && lastStatus.current !== "called") navigator.vibrate?.([300, 150, 300]);
    lastStatus.current = ticket.status;
  }, [ticket.status]);

  return (
    <>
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
    </>
  );
}
