"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { dayIn } from "@/queue/day";
import { readRememberedTicket } from "@/app/t/[token]/remember";

export function JoinButton() {
  const { pending } = useFormStatus();
  return (
    <button className="button" type="submit" disabled={pending}>
      {pending ? "Getting your number…" : "Get my number"}
    </button>
  );
}

/** If this phone already has a Ticket here today, go straight back to it. */
export function ResumeTicket({ slug, timezone }: { slug: string; timezone: string }) {
  const router = useRouter();
  useEffect(() => {
    const remembered = readRememberedTicket(slug);
    if (remembered && remembered.day === dayIn(timezone, new Date())) {
      router.replace(`/t/${remembered.token}`);
    }
  }, [router, slug, timezone]);
  return null;
}
