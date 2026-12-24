"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { PlusIcon } from "@/components/icons";
import { KapilaFigure } from "@/kapila/figure";
import { kapilaFor } from "@/kapila/kapila";
import { durationText, roundMinutes } from "@/queue/estimate";
import type { LineEntry, StaffView } from "@/queue/queue";
import { usePoll } from "@/lib/use-poll";
import type { SignInState, StaffActionKind, StaffOutcome, WalkInOutcome } from "./actions";

export function PinForm({
  action,
}: {
  action: (prev: SignInState, formData: FormData) => Promise<SignInState>;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  return (
    <form action={formAction} className="form">
      <label htmlFor="pin" className="field-label">
        Staff PIN
      </label>
      <input
        id="pin"
        name="pin"
        className="input"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={8}
        required
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? "pin-error" : undefined}
      />
      {state.error && (
        <p id="pin-error" className="field-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="button" type="submit" disabled={pending} aria-busy={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? "Checking…" : "Open Staff screen"}
      </button>
    </form>
  );
}

/** A long line folds after this many, so walk-ins and closing stay within reach. */
const LINE_SHOWN = 8;

export function StaffScreen({
  slug,
  initial,
  act,
  prioritize,
  giveNumber,
}: {
  slug: string;
  initial: StaffView;
  act: (kind: StaffActionKind) => Promise<StaffOutcome>;
  prioritize: (number: number, priority: boolean) => Promise<StaffOutcome>;
  giveNumber: (priority: boolean) => Promise<WalkInOutcome>;
}) {
  const [status, setStatus] = usePoll<StaffView>(`/api/staff/${encodeURIComponent(slug)}/status`, initial, 2000);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<StaffActionKind | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [walkIn, setWalkIn] = useState<WalkInOutcome["walkIn"]>(null);

  function run(kind: StaffActionKind) {
    setRunning(kind);
    startTransition(async () => {
      const outcome = await act(kind);
      setStatus(outcome.status);
      setMessage(outcome.message);
      setRunning(null);
    });
  }

  function togglePriority(entry: LineEntry) {
    startTransition(async () => {
      const outcome = await prioritize(entry.number, !entry.priority);
      setStatus(outcome.status);
      setMessage(outcome.message);
    });
  }

  function addWalkIn(priority: boolean) {
    startTransition(async () => {
      const outcome = await giveNumber(priority);
      setStatus(outcome.status);
      setMessage(outcome.message);
      setWalkIn(outcome.walkIn);
    });
  }

  const someoneCalled = status.nowServing !== null;
  const next = status.line[0];

  return (
    <div className="staff">
      <div className="staff-now">
        <section className="ticket" aria-label="Now serving">
          <header className="ticket-head">
            <span>Now serving</span>
            <span className="figure">Served today: {status.servedToday}</span>
          </header>
          {status.nowServing === null ? (
            <div className="ticket-body">
              <p className="idle">{next ? "Nobody at the counter. Tap Call next." : "Nobody in line yet."}</p>
            </div>
          ) : (
            <div className="ticket-body ticket-body-kapila">
              <div>
                <p className="number" key={status.nowServing} data-digits={String(status.nowServing).length}>
                  {status.nowServing}
                </p>
                <p className="ticket-kapila-name">{kapilaFor(status.nowServing).name}</p>
              </div>
              <KapilaFigure number={status.nowServing} />
            </div>
          )}
        </section>
        <button
          className="button button-xl call-next"
          type="button"
          onClick={() => run("callNext")}
          disabled={pending || (!next && !someoneCalled)}
          aria-busy={running === "callNext"}
        >
          {running === "callNext" && <span className="spinner" aria-hidden="true" />}
          <span>
            {running === "callNext" ? "Calling…" : next || !someoneCalled ? "Call next" : "Finish"}
            {next && running !== "callNext" && (
              <small>
                Number {next.number}, {kapilaFor(next.number).name}
              </small>
            )}
          </span>
        </button>
        <div className="button-row button-row-4">
          <button className="button button-secondary" type="button" onClick={() => run("recall")} disabled={pending || !someoneCalled}>
            Call again
          </button>
          <button className="button button-secondary" type="button" onClick={() => run("skip")} disabled={pending || !someoneCalled}>
            Skip
          </button>
          <button className="button button-secondary" type="button" onClick={() => run("markServed")} disabled={pending || !someoneCalled}>
            Served
          </button>
          <button className="button button-secondary" type="button" onClick={() => run("undo")} disabled={pending}>
            Undo
          </button>
        </div>
        <p className="status" role="status" aria-atomic="true">
          {message}
        </p>
      </div>

      <div className="staff-line">
        <section aria-labelledby="line-title">
          <div className="staff-line-head">
            <h2 id="line-title">
              In line <span className="of">{status.waitingCount}</span>
            </h2>
            {status.waitMinutes !== null && status.waitingCount > 0 && (
              <p className="label">New customers wait about {durationText(roundMinutes(status.waitMinutes))}</p>
            )}
          </div>
          {status.line.length === 0 ? (
            <p className="note">Nobody is waiting. New numbers show up here on their own.</p>
          ) : (
            <ol className="line-list">
              {(showAll ? status.line : status.line.slice(0, LINE_SHOWN)).map((entry) => (
                <li key={entry.number}>
                  <KapilaFigure number={entry.number} />
                  <span className="line-list-number">{entry.number}</span>
                  <span className="line-list-about">
                    <WaitedFor since={entry.joinedAt} />
                    {entry.returned ? " · Came back" : entry.walkIn ? " · Walk-in" : ""}
                  </span>
                  <button
                    className="chip"
                    type="button"
                    aria-pressed={entry.priority}
                    aria-label={`Priority for number ${entry.number}`}
                    onClick={() => togglePriority(entry)}
                    disabled={pending}
                  >
                    Priority
                  </button>
                </li>
              ))}
            </ol>
          )}
          {status.line.length > LINE_SHOWN && (
            <button className="button-link line-all" type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
              {showAll ? "Show fewer" : `Show all ${status.line.length}`}
            </button>
          )}
          <p className="field-help">Priority is for seniors, PWD and pregnant customers. They are called first.</p>
        </section>

        {!status.locked && (
          <section className="panel stack" aria-labelledby="walk-in-title">
            <h2 id="walk-in-title" className="panel-title">
              No phone? Give a number
            </h2>
            {walkIn && (
              <div className="walk-in" role="status">
                <KapilaFigure number={walkIn.number} />
                <div>
                  <p className="walk-in-number">Number {walkIn.number}</p>
                  <p className="field-help">
                    They&apos;re the {kapilaFor(walkIn.number).name} today. A companion can scan this to follow along.
                  </p>
                </div>
                {/* The SVG comes from our own QR generator, not from user input. */}
                <div className="walk-in-qr" dangerouslySetInnerHTML={{ __html: walkIn.qr }} />
              </div>
            )}
            <div className="walk-in-actions">
              <button className="button button-secondary" type="button" onClick={() => addWalkIn(false)} disabled={pending}>
                <PlusIcon />
                Regular
              </button>
              <button className="button button-secondary" type="button" onClick={() => addWalkIn(true)} disabled={pending}>
                <PlusIcon />
                Priority
              </button>
            </div>
          </section>
        )}

        {status.locked ? (
          <div className="notice" data-tone="locked" role="note">
            <p className="notice-title">The line can&apos;t open today</p>
            <p>The shop&apos;s Pila subscription needs payment. Ask the owner to check the Owner page.</p>
          </div>
        ) : (
          <div className="open-toggle">
            <span className={status.isOpen ? "badge badge-open" : "badge badge-closed"}>
              {status.isOpen ? "Line open" : "Line closed"}
            </span>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => run(status.isOpen ? "close" : "open")}
              disabled={pending}
            >
              {status.isOpen ? "Close the line" : "Open the line"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** "12 min", counted on this device so it keeps moving. */
function WaitedFor({ since }: { since: string }) {
  const [minutes, setMinutes] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMinutes(Math.max(0, Math.floor((Date.now() - Date.parse(since)) / 60_000)));
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 20_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [since]);
  if (minutes === null) return null;
  return <>{minutes === 0 ? "Just joined" : `Waited ${durationText(minutes)}`}</>;
}
