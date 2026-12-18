"use server";

import { getQueue } from "@/queue/server";
import type { TicketView } from "@/queue/queue";
import type { PushTarget } from "@/notify/notifier";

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

/** Saves this browser's push subscription for the Ticket. */
export async function savePushSubscription(token: string, subscription: PushTarget): Promise<boolean> {
  if (typeof subscription?.endpoint !== "string" || !subscription.endpoint.startsWith("https://")) return false;
  if (typeof subscription.keys?.p256dh !== "string" || typeof subscription.keys?.auth !== "string") return false;
  return getQueue().savePushSubscription(token, subscription);
}
