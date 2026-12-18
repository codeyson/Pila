// Remembers this phone's Ticket per Business, so scanning the Join QR again
// (or reopening the browser) brings the Customer back to their Ticket page.

export interface RememberedTicket {
  token: string;
  day: string;
}

const key = (slug: string) => `pila:ticket:${slug}`;

export function rememberTicket(slug: string, ticket: RememberedTicket) {
  try {
    localStorage.setItem(key(slug), JSON.stringify(ticket));
  } catch {
    // Private mode or storage full: the Ticket URL still works on its own.
  }
}

export function readRememberedTicket(slug: string): RememberedTicket | null {
  try {
    const raw = localStorage.getItem(key(slug));
    return raw ? (JSON.parse(raw) as RememberedTicket) : null;
  } catch {
    return null;
  }
}
