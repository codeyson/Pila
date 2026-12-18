"use client";

import { useActionState, useState, useTransition } from "react";
import type { QueueStatus } from "@/queue/queue";
import { usePoll } from "@/lib/use-poll";
import type { CallNextOutcome, SignInState } from "./actions";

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
  callNext,
}: {
  slug: string;
  initial: QueueStatus;
  callNext: () => Promise<CallNextOutcome>;
}) {
  const [status, setStatus] = usePoll<QueueStatus>(`/api/staff/${encodeURIComponent(slug)}/status`, initial);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function onCallNext() {
    startTransition(async () => {
      const outcome = await callNext();
      setStatus(outcome.status);
      setMessage(outcome.message);
    });
  }

  return (
    <>
      <section className="card" aria-label="Now serving">
        <p className="label">Now serving</p>
        <p className="number">{status.nowServing ?? "–"}</p>
      </section>
      <div className="stat">
        <span className="label">Waiting</span>
        <strong>{status.waitingCount}</strong>
      </div>
      <button
        className="button button-xl"
        type="button"
        onClick={onCallNext}
        disabled={pending}
        aria-busy={pending}
      >
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? "Calling…" : "Call next"}
      </button>
      <p className="status" role="status" aria-atomic="true">
        {message}
      </p>
    </>
  );
}
