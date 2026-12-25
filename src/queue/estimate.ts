/**
 * How long a wait is likely to be (see CONTEXT.md: Wait estimate). It uses the
 * shop's own Pace, so it's a guess that gets better as the shop serves people.
 */

/** Fewer served Tickets than this is too little to guess from. */
export const MIN_PACE_SAMPLES = 3;
/** The Pace is the median of this many of the latest served Tickets. */
export const PACE_SAMPLES = 20;

/**
 * Whole minutes until a Ticket with `ahead` people before it is called, or null
 * when the Pace isn't known yet. `servingSeconds` is how long the current
 * Customer has been at the counter, or null if nobody is.
 */
export function estimateWait(ahead: number, paceSeconds: number | null, servingSeconds: number | null): number | null {
  if (paceSeconds === null) return null;
  const current = servingSeconds === null ? 0 : Math.max(0, paceSeconds - servingSeconds);
  return Math.ceil((current + ahead * paceSeconds) / 60);
}

/** Minutes in words that stay short on a small phone: "45 min", "2 hr", "3 hr 10 min". */
export function durationText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} hr${rest ? ` ${rest} min` : ""}`;
}

/** Rounded the way people say it: 7, then 15, 20, 25, then 70, 80. */
export function roundMinutes(minutes: number): number {
  if (minutes <= 10) return Math.max(1, Math.round(minutes));
  const step = minutes <= 60 ? 5 : 10;
  return Math.round(minutes / step) * step;
}
