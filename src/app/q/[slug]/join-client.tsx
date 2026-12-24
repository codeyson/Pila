"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { customerText, type Lang } from "@/i18n/customer";
import { forgetTicket, readTodaysTicket } from "@/lib/remembered-ticket";
import { SMS_ON } from "@/lib/sms";
import type { JoinState } from "./actions";

export function JoinForm({
  lang,
  action,
}: {
  lang: Lang;
  action: (prev: JoinState, formData: FormData) => Promise<JoinState>;
}) {
  const t = customerText(lang);
  const [state, formAction, pending] = useActionState(action, { error: null, phone: "" });
  return (
    <form action={formAction} className="form">
      {SMS_ON && (
        <>
          <label htmlFor="phone" className="field-label">
            {t.phoneLabel} <span className="optional">{t.optional}</span>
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
            {t.phoneHelp}
          </p>
          {state.error && (
            <p id="phone-error" className="field-error" role="alert">
              {t.invalidPhone}
            </p>
          )}
        </>
      )}
      <button className="button" type="submit" disabled={pending} aria-busy={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? t.gettingNumber : t.getNumber}
      </button>
    </form>
  );
}

/** If this phone already has a Ticket here today, go straight back to it. */
export function ResumeTicket({ slug, timezone }: { slug: string; timezone: string }) {
  const router = useRouter();
  useEffect(() => {
    const today = readTodaysTicket(slug, timezone);
    if (!today) return;
    // Only go back to a Ticket that is still in line. After being served, leaving
    // or expiring, scanning the QR again must give a new number.
    let cancelled = false;
    fetch(`/api/tickets/${encodeURIComponent(today.token)}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((ticket: { status?: string } | null) => {
        if (cancelled) return;
        if (ticket && ["waiting", "called", "skipped"].includes(ticket.status ?? "")) {
          router.replace(`/t/${today.token}`);
        } else if (ticket) {
          forgetTicket(slug);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [router, slug, timezone]);
  return null;
}
