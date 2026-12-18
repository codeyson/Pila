"use client";

import Link from "next/link";
import { BookmarkIcon } from "@/components/icons";

import { useEffect, useRef, useState, useTransition } from "react";
import { customerText, type CustomerText, type Lang } from "@/i18n/customer";
import type { TicketView } from "@/queue/queue";
import { usePoll } from "@/lib/use-poll";
import { leaveQueue, returnToQueue } from "./actions";
import { NotifyButton } from "./notify-button";

/** One contextual sentence for the Ticket's state; also what screen readers announce. */
function statusMessage(ticket: TicketView, t: CustomerText): string {
  switch (ticket.status) {
    case "waiting":
      return ticket.peopleAhead === 0 ? t.statusNext : t.statusAhead(ticket.peopleAhead);
    case "called":
      return t.statusCalled;
    case "skipped":
      return t.statusSkipped;
    case "served":
      return t.statusServed;
    case "expired":
      return t.statusExpired;
    case "left":
      return t.statusLeft;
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

/** The Ticket's day, e.g. "Dec 18", so a customer can tell today's Ticket from an old one. */
function ticketDay(day: string, lang: Lang) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(lang === "tl" ? "fil-PH" : "en-PH", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

const finished = new Set<TicketView["status"]>(["served", "expired", "left"]);

export function LiveTicket({ token, initial, lang }: { token: string; initial: TicketView; lang: Lang }) {
  const t = customerText(lang);
  const [ticket, setTicket] = usePoll<TicketView>(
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

  const [working, startWork] = useTransition();
  const [tooLate, setTooLate] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  function imBack() {
    startWork(async () => {
      const outcome = await returnToQueue(token);
      if (outcome.ticket) setTicket(outcome.ticket);
      setTooLate(outcome.tooLate);
    });
  }

  function leave() {
    startWork(async () => {
      const next = await leaveQueue(token);
      if (next) setTicket(next);
      setConfirmLeave(false);
    });
  }

  const canLeave = ticket.status === "waiting" || ticket.status === "skipped";

  return (
    <>
      <section className="ticket" data-tone={tone[ticket.status]} aria-label={t.yourNumber}>
        <header className="ticket-head">
          <span>{t.yourNumber}</span>
          <span className="figure">{ticketDay(ticket.day, lang)}</span>
        </header>
        <div className="ticket-body">
          <p className="number">{ticket.number}</p>
        </div>
        {ticket.status === "waiting" && (
          <dl className="ticket-cells">
            <div>
              <dt>{t.nowServing}</dt>
              <dd>{ticket.nowServing ?? "–"}</dd>
            </div>
            <div>
              <dt>{t.aheadOfYou}</dt>
              <dd>{ticket.peopleAhead}</dd>
            </div>
          </dl>
        )}
      </section>
      <p className="status" role="status" aria-atomic="true">
        {statusMessage(ticket, t)}
      </p>
      {ticket.status === "skipped" && ticket.graceEndsAt && (
        <>
          <Countdown until={ticket.graceEndsAt} label={t.timeLeft} />
          <button className="button button-attention" type="button" onClick={imBack} disabled={working} aria-busy={working}>
            {working && <span className="spinner" aria-hidden="true" />}
            {t.imBack}
          </button>
        </>
      )}
      {tooLate && (
        <p className="status" role="alert">
          {t.tooLate}
        </p>
      )}
      {ticket.status === "waiting" && <NotifyButton token={token} lang={lang} />}
      {canLeave && (
        <div className="leave">
          {confirmLeave ? (
            <>
              <p className="status">{t.leaveConfirm}</p>
              <div className="leave-confirm">
                <button className="button button-danger" type="button" onClick={leave} disabled={working}>
                  {t.leaveYes}
                </button>
                <button className="button button-secondary" type="button" onClick={() => setConfirmLeave(false)} disabled={working}>
                  {t.leaveNo}
                </button>
              </div>
            </>
          ) : (
            <button className="button-link" type="button" onClick={() => setConfirmLeave(true)}>
              {t.leave}
            </button>
          )}
        </div>
      )}
      {finished.has(ticket.status) ? (
        <Link className="button" href={`/q/${encodeURIComponent(ticket.businessSlug)}`}>
          {t.newNumber}
        </Link>
      ) : (
        <p className="hint">
          <BookmarkIcon />
          {t.bookmarkHint}
        </p>
      )}
    </>
  );
}

function Countdown({ until, label }: { until: string; label: string }) {
  // Starts on the client only, so the server never renders a stale time.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  if (now === null) return null;
  const left = Math.max(0, new Date(until).getTime() - now);
  const minutes = Math.floor(left / 60000);
  const seconds = Math.floor((left % 60000) / 1000);
  return (
    <p className="time-left">
      {label}{" "}
      <strong className="countdown">
        {minutes}:{String(seconds).padStart(2, "0")}
      </strong>
    </p>
  );
}
