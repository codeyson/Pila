"use client";

import { useActionState, useState, useTransition } from "react";
import type { QueueStatus } from "@/queue/queue";
import { usePoll } from "@/lib/use-poll";
import type { SignInState, StaffActionKind, StaffOutcome } from "./actions";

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

export function StaffScreen({
  slug,
  initial,
  act,
}: {
  slug: string;
  initial: QueueStatus;
  act: (kind: StaffActionKind) => Promise<StaffOutcome>;
}) {
  const [status, setStatus] = usePoll<QueueStatus>(`/api/staff/${encodeURIComponent(slug)}/status`, initial);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<StaffActionKind | null>(null);

  function run(kind: StaffActionKind) {
    setRunning(kind);
    startTransition(async () => {
      const outcome = await act(kind);
      setStatus(outcome.status);
      setMessage(outcome.message);
      setRunning(null);
    });
  }

  const someoneCalled = status.nowServing !== null;

  return (
    <>
      <section className="ticket" aria-label="Now serving">
        <header className="ticket-head">
          <span>Now serving</span>
        </header>
        <div className="ticket-body">
          {status.nowServing === null ? (
            <p className="idle">Nobody right now. Tap Call next.</p>
          ) : (
            <p className="number">{status.nowServing}</p>
          )}
        </div>
        <dl className="ticket-cells">
          <div>
            <dt>Waiting</dt>
            <dd>{status.waitingCount}</dd>
          </div>
          <div>
            <dt>Line</dt>
            <dd>{status.locked ? "Paused" : status.isOpen ? "Open" : "Closed"}</dd>
          </div>
        </dl>
      </section>
      <button
        className="button button-xl"
        type="button"
        onClick={() => run("callNext")}
        disabled={pending}
        aria-busy={running === "callNext"}
      >
        {running === "callNext" && <span className="spinner" aria-hidden="true" />}
        {running === "callNext" ? "Calling…" : "Call next"}
      </button>
      <div className="button-row">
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
    </>
  );
}
