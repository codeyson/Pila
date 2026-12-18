// Remembers this phone's Ticket per Business, so scanning the Join QR again
// (or reopening the browser) brings the Customer back to their Ticket page.

import { dayIn } from "@/queue/day";

export interface RememberedTicket {
  token: string;
  day: string;
}

const storageKey = (slug: string) => `pila:ticket:${slug}`;

export function rememberTicket(slug: string, ticket: RememberedTicket) {
  try {
    localStorage.setItem(storageKey(slug), JSON.stringify(ticket));
  } catch {
    // Private mode or storage full: the Ticket URL still works on its own.
  }
}

export function forgetTicket(slug: string) {
  try {
    localStorage.removeItem(storageKey(slug));
  } catch {
    // Nothing to forget.
  }
}

export function readRememberedTicket(slug: string): RememberedTicket | null {
  try {
    const raw = localStorage.getItem(storageKey(slug));
    return raw ? (JSON.parse(raw) as RememberedTicket) : null;
  } catch {
    return null;
  }
}

/** This phone's Ticket at the Business, if it was issued today in the Business's time zone. */
export function readTodaysTicket(slug: string, timezone: string): RememberedTicket | null {
  const remembered = readRememberedTicket(slug);
  return remembered && remembered.day === dayIn(timezone, new Date()) ? remembered : null;
}
