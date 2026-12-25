"use server";

import { getQueue } from "@/queue/server";
import type { Rating, TicketView } from "@/queue/queue";
import type { PushTarget } from "@/notify/notifier";
import { isKnownPushEndpoint } from "@/notify/push-endpoint";

export type ReturnOutcome = { ticket: TicketView | null; tooLate: boolean };

/** A skipped Customer taps "I'm back". The token is the Customer's proof. */
export async function returnToQueue(token: string): Promise<ReturnOutcome> {
  const queue = getQueue();
  const result = await queue.returnFromSkip(token);
  return { ticket: await queue.getTicket(token), tooLate: result.kind === "too_late" };
}

/** The Customer leaves the line themselves. */
export async function leaveQueue(token: string): Promise<TicketView | null> {
  const queue = getQueue();
  await queue.leave(token);
  return queue.getTicket(token);
}

/** Saves this browser's push subscription for the Ticket. `confirm` sends a first alert to prove it works. */
export async function savePushSubscription(token: string, subscription: PushTarget, confirm: boolean): Promise<boolean> {
  if (!isKnownPushEndpoint(subscription?.endpoint)) return false;
  if (typeof subscription.keys?.p256dh !== "string" || typeof subscription.keys?.auth !== "string") return false;
  return getQueue().savePushSubscription(token, subscription, { confirm });
}

/** The served Customer says how it went. */
export async function rateVisit(token: string, rating: Rating): Promise<boolean> {
  return getQueue().rate(token, rating);
}
