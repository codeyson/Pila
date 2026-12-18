"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { readTodaysTicket } from "@/lib/remembered-ticket";

export function JoinButton() {
  const { pending } = useFormStatus();
  return (
    <button className="button" type="submit" disabled={pending} aria-busy={pending}>
      {pending && <span className="spinner" aria-hidden="true" />}
      {pending ? "Getting your number…" : "Get my number"}
    </button>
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
