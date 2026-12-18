"use server";

import { getQueue } from "@/queue/server";
import type { TicketView } from "@/queue/queue";

export type ReturnOutcome = { ticket: TicketView | null; message: string | null };

/** A skipped Customer taps "I'm back". The token is the Customer's proof. */
export async function returnToQueue(token: string): Promise<ReturnOutcome> {
  const queue = getQueue();
  const result = await queue.returnFromSkip(token);
  const ticket = await queue.getTicket(token);
  const message =
    result.kind === "returned"
      ? null
      : result.kind === "too_late"
        ? "Sorry, the 5 minutes are up. Scan the QR code to get a new number."
        : null;
  return { ticket, message };
}
