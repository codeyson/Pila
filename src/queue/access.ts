/**
 * Whether a Business may run its Queue on a given Queue day (see CONTEXT.md:
 * Trial, Paid until). A lock never closes a running Queue: it applies from the
 * Queue day after the last unlocked day.
 */

export const TRIAL_DAYS = 14;
export const PAYMENT_DAYS = 30;
export const GRACE_DAYS = 3;
export const WARNING_DAYS = 3;

export type AccessState = "unlimited" | "trial" | "paid" | "grace" | "locked";

export interface Access {
  state: AccessState;
  /** The last Queue day the Queue can run (YYYY-MM-DD), or null if it never locks. */
  lastOpenDay: string | null;
  /** Queue days left after today before the lock, or null if it never locks. */
  daysLeft: number | null;
  /** True from WARNING_DAYS before the lock until it happens. */
  warn: boolean;
}

export interface AccessDates {
  trialEndsOn: string | null;
  paidUntil: string | null;
}

/** Adds whole days to a YYYY-MM-DD date. */
export function addDays(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function accessOn({ trialEndsOn, paidUntil }: AccessDates, today: string): Access {
  if (!trialEndsOn && !paidUntil) return { state: "unlimited", lastOpenDay: null, daysLeft: null, warn: false };
  const lastOpenDay = paidUntil ? addDays(paidUntil, GRACE_DAYS) : trialEndsOn!;
  const daysLeft = daysBetween(today, lastOpenDay);
  if (daysLeft < 0) return { state: "locked", lastOpenDay, daysLeft: 0, warn: true };
  const state: AccessState = paidUntil ? (today > paidUntil ? "grace" : "paid") : "trial";
  return { state, lastOpenDay, daysLeft, warn: daysLeft <= WARNING_DAYS || state === "grace" };
}

/**
 * Marking a payment adds PAYMENT_DAYS from the later of today and the current
 * end date (Paid until, or Trial end if never paid), so early payers keep their days.
 */
export function paidUntilAfterPayment({ trialEndsOn, paidUntil }: AccessDates, today: string): string {
  const current = paidUntil ?? trialEndsOn;
  const base = current && current > today ? current : today;
  return addDays(base, PAYMENT_DAYS);
}
