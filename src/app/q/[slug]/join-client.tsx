"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { readTodaysTicket } from "@/lib/remembered-ticket";
import type { JoinState } from "./actions";

export function JoinForm({
  action,
}: {
  action: (prev: JoinState, formData: FormData) => Promise<JoinState>;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null, phone: "" });
  return (
    <form action={formAction} className="form">
      <label htmlFor="phone" className="field-label">
        Mobile number <span className="optional">(optional)</span>
      </label>
      <input
        id="phone"
        name="phone"
        type="tel"
        className="input input-text"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="0917 123 4567"
        defaultValue={state.phone}
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? "phone-error phone-help" : "phone-help"}
      />
      <p id="phone-help" className="field-help">
        We&apos;ll send one text when it&apos;s almost your turn. Your number is only used for this and is
        deleted at midnight.
      </p>
      {state.error && (
        <p id="phone-error" className="field-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="button" type="submit" disabled={pending} aria-busy={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? "Getting your number…" : "Get my number"}
      </button>
    </form>
  );
}

/** If this phone already has a Ticket here today, go straight back to it. */
export function ResumeTicket({ slug, timezone }: { slug: string; timezone: string }) {
  const router = useRouter();
  useEffect(() => {
    const today = readTodaysTicket(slug, timezone);
    if (today) router.replace(`/t/${today.token}`);
  }, [router, slug, timezone]);
  return null;
}
