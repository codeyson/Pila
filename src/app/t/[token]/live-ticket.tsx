"use client";

import Link from "next/link";
import { BookmarkIcon, CheckIcon } from "@/components/icons";

import { useEffect, useRef, useState, useTransition } from "react";
import { RollingNumber } from "@/components/rolling-number";
import { LineView } from "@/components/line-view";
import { customerText, waitText, type CustomerText, type Lang } from "@/i18n/customer";
import { KapilaFigure } from "@/kapila/figure";
import { kapilaFor } from "@/kapila/kapila";
import { BRAND } from "@/lib/brand";
import { chime } from "@/lib/chime";
import type { TicketView } from "@/queue/queue";
import { onceOnline, rethrowUnlessOffline } from "@/lib/connection";
import { useStayAwake } from "@/lib/use-stay-awake";
import { OfflineNote } from "@/components/offline-note";
import { usePoll } from "@/lib/use-poll";
import { leaveQueue, returnToQueue } from "./actions";
import { NotifyButton } from "./notify-button";
import { RateVisit } from "./rate-visit";
import { YourTurn } from "./your-turn";

/** With this many people ahead or fewer, the Customer should already be back at the shop. */
const STAY_CLOSE = 3;

/** What to do now, in one sentence. The numbers themselves are on the Ticket. */
function statusMessage(ticket: TicketView, t: CustomerText): string {
  switch (ticket.status) {
    case "waiting":
      return ticket.peopleAhead === 0 ? t.statusNext : ticket.peopleAhead <= STAY_CLOSE ? t.statusSoon : t.statusFree(STAY_CLOSE);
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

export function LiveTicket({
  token,
  initial,
  lang,
  isOwner,
}: {
  token: string;
  initial: TicketView;
  lang: Lang;
  /** The shop's Owner is trying their own line, so show them the way back to call it. */
  isOwner: boolean;
}) {
  const t = customerText(lang);
  const [ticket, setTicket, staleSince] = usePoll<TicketView>(
    `/api/tickets/${encodeURIComponent(token)}`,
    initial,
    finished.has(initial.status) ? 60_000 : 3000,
  );

  // Ring once per call: when the Ticket is called, and each time Staff tap Call again.
  const lastRing = useRef(ticket.rungAt);
  useEffect(() => {
    if (ticket.rungAt && ticket.rungAt !== lastRing.current) {
      navigator.vibrate?.([300, 150, 300, 150, 600]);
      chime();
    }
    lastRing.current = ticket.rungAt;
  }, [ticket.rungAt]);
  // The full-screen call stays until the Customer answers it; a new ring opens it again.
  const [answered, setAnswered] = useState<string | null>(null);

  const [working, startWork] = useTransition();
  const [tooLate, setTooLate] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const [failed, setFailed] = useState(false);
  function work(action: () => Promise<void>) {
    setFailed(false);
    startWork(async () => {
      try {
        await action();
      } catch (error) {
        rethrowUnlessOffline(error);
        setFailed(true);
        onceOnline(() => setFailed(false));
      }
    });
  }

  function imBack() {
    work(async () => {
      const outcome = await returnToQueue(token);
      if (outcome.ticket) setTicket(outcome.ticket);
      setTooLate(outcome.tooLate);
    });
  }

  function leave() {
    work(async () => {
      const next = await leaveQueue(token);
      if (next) setTicket(next);
      setConfirmLeave(false);
    });
  }

  // The tab itself tells how it's going, for people who switch to another app or tab.
  const tabTitle =
    ticket.status === "called"
      ? t.calledTitle
      : ticket.status === "waiting"
        ? `${ticket.number} · ${ticket.peopleAhead === 0 ? t.tabNext : t.tabAhead(ticket.peopleAhead)}`
        : `${ticket.number} · ${BRAND}`;
  useEffect(() => {
    document.title = tabTitle;
  }, [tabTitle]);
  useStayAwake(ticket.status === "called" || (ticket.status === "waiting" && ticket.peopleAhead <= 1));

  const kapila = kapilaFor(ticket.number);
  const canLeave = ticket.status === "waiting" || ticket.status === "skipped";

  return (
    <div className="pair">
      <div className="stack">
        <OfflineNote since={staleSince} text={t.offline} />
        <section
          className="ticket"
          data-tone={tone[ticket.status]}
          data-fresh={initial.status === "waiting"}
          data-next={ticket.status === "waiting" && ticket.peopleAhead === 0}
          aria-label={t.yourNumber}
        >
          <header className="ticket-head">
            <span>{t.yourNumber}</span>
            <span className="figure">{ticketDay(ticket.day, lang)}</span>
          </header>
          <div className="ticket-body ticket-body-kapila">
            <div>
              <p className="number" data-digits={String(ticket.number).length}>
                {ticket.number}
              </p>
              <p className="ticket-kapila-name">{t.youAre(kapila.name)}</p>
            </div>
            <KapilaFigure number={ticket.number} />
            {ticket.status === "served" && (
              <span className="ticket-stamp" aria-hidden="true">
                <CheckIcon />
              </span>
            )}
          </div>
          {ticket.status === "waiting" && (
            <dl className="ticket-cells">
              <div>
                <dt>{t.aheadOfYou}</dt>
                <dd>
                  <RollingNumber value={ticket.peopleAhead} />
                </dd>
              </div>
              {ticket.waitMinutes === null ? (
                <div>
                  <dt>{t.nowServing}</dt>
                  <dd>{ticket.nowServing ?? "–"}</dd>
                </div>
              ) : (
                <div>
                  <dt>{t.yourWait}</dt>
                  <dd className="cell-words">{waitText(t, ticket.waitMinutes)}</dd>
                  {ticket.waitMinutes > 1 && <ReadyAround minutes={ticket.waitMinutes} t={t} />}
                </div>
              )}
            </dl>
          )}
        </section>
        {ticket.status === "called" && ticket.rungAt && answered !== ticket.rungAt && (
          <YourTurn number={ticket.number} t={t} onAnswer={() => setAnswered(ticket.rungAt)} />
        )}
        {ticket.status === "waiting" && (
          <LineView
            serving={ticket.nowServing}
            ahead={ticket.nearbyAhead.slice(-3)}
            hidden={ticket.peopleAhead - Math.min(3, ticket.nearbyAhead.length)}
            you={ticket.number}
            youLabel={t.you}
          />
        )}
        {ticket.status === "waiting" && ticket.waitMinutes !== null && (
          <p className="field-help estimate">{t.estimateNote}</p>
        )}
      </div>
      <div className="stack ticket-side">
        {isOwner && <OwnerNext slug={ticket.businessSlug} waiting={ticket.status === "waiting"} />}
        <p className="status" role="status" aria-atomic="true">
          {ticket.status === "waiting" && <span className="sr-only">{t.statusAhead(ticket.peopleAhead)} </span>}
          {statusMessage(ticket, t)}
        </p>
        {ticket.status === "waiting" && <NotifyButton token={token} lang={lang} />}
        {ticket.status === "waiting" && (ticket.priority || ticket.priorityAhead > 0) && (
          <p className="note">{ticket.priority ? t.priorityYou : t.priorityAhead}</p>
        )}
        {ticket.status === "served" && (
          <RateVisit token={token} t={t} initial={ticket.rating} waitedMinutes={ticket.waitedMinutes} />
        )}
        {ticket.status === "skipped" && ticket.graceEndsAt && (
          <>
            <Countdown until={ticket.graceEndsAt} label={t.timeLeft} />
            <button
              className="button button-attention"
              type="button"
              onClick={imBack}
              disabled={working}
              aria-busy={working}
            >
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
        {failed && (
          <p className="field-error" role="alert">
            {t.offlineTry}
          </p>
        )}
        {ticket.status === "waiting" && (
          <section className="fact" aria-labelledby="fact-title">
            <h2 id="fact-title">{t.meet(kapila.name, kapila.english)}</h2>
            <p>{kapila.fact[lang]}</p>
          </section>
        )}
        {canLeave && (
          <div className="leave">
            {confirmLeave ? (
              <>
                <p className="status">{t.leaveConfirm}</p>
                <div className="leave-confirm">
                  <button className="button button-danger" type="button" onClick={leave} disabled={working}>
                    {t.leaveYes}
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => setConfirmLeave(false)}
                    disabled={working}
                  >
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
      </div>
    </div>
  );
}

/** Only the signed-in Owner sees this. Like the other Owner pages, it is in English. */
function OwnerNext({ slug, waiting }: { slug: string; waiting: boolean }) {
  return (
    <section className="owner-next" lang="en" aria-label="For the owner">
      <p>
        {waiting
          ? "This is what your customers see. Now be the staff and call it."
          : "That's the whole line, from joining to being called."}{" "}
        <span className="field-help">Only you see this.</span>
      </p>
      {waiting ? (
        <Link className="button" href={`/staff/${encodeURIComponent(slug)}`}>
          Now call this number
        </Link>
      ) : (
        <Link className="button button-secondary" href={`/owner/${encodeURIComponent(slug)}`}>
          Back to your dashboard
        </Link>
      )}
    </section>
  );
}

/** "Around 2:40 PM". Client only, since it depends on the clock. */
function ReadyAround({ minutes, t }: { minutes: number; t: CustomerText }) {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const show = setTimeout(() => {
      const step = 5 * 60_000;
      const at = new Date(Math.round((Date.now() + minutes * 60_000) / step) * step);
      setTime(at.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }));
    }, 0);
    return () => clearTimeout(show);
  }, [minutes]);
  return <dd className="cell-sub">{time ? t.around(time) : "\u00a0"}</dd>;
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
