/**
 * How Pila reaches a Customer's phone. The Queue module decides *when*; a
 * Notifier only delivers. Tests use the fake; the app picks real adapters.
 */

/** A browser's Web Push subscription, as PushSubscription.toJSON() gives it. */
export interface PushTarget {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface PushMessage {
  title: string;
  body: string;
  /** The page to open when the notification is tapped. */
  url: string;
}

export type PushOutcome = "sent" | "gone" | "failed";

export interface Notifier {
  /** Sends one SMS. `to` is an E.164 Philippine mobile number, e.g. +639171234567. */
  sms(to: string, message: string): Promise<void>;
  /** "gone" means the browser dropped the subscription; stop using it. "failed" means it wasn't delivered this time. */
  push(target: PushTarget, message: PushMessage): Promise<PushOutcome>;
}

export interface SentSms {
  to: string;
  message: string;
}

/** Records messages instead of sending them. Endpoints in goneEndpoints answer "gone", in failingEndpoints "failed". */
export function createFakeNotifier(): Notifier & {
  sent: SentSms[];
  pushed: { to: string; message: PushMessage }[];
  goneEndpoints: Set<string>;
  failingEndpoints: Set<string>;
} {
  const sent: SentSms[] = [];
  const pushed: { to: string; message: PushMessage }[] = [];
  const goneEndpoints = new Set<string>();
  const failingEndpoints = new Set<string>();
  return {
    sent,
    pushed,
    goneEndpoints,
    failingEndpoints,
    async sms(to, message) {
      sent.push({ to, message });
    },
    async push(target, message) {
      pushed.push({ to: target.endpoint, message });
      if (goneEndpoints.has(target.endpoint)) return "gone";
      return failingEndpoints.has(target.endpoint) ? "failed" : "sent";
    },
  };
}

/** When SEMAPHORE_API_KEY is not set (local dev, previews): log what would be sent. */
export async function logSms(to: string, message: string) {
  // Only the last 2 digits, so logs don't hold Customers' phone numbers.
  console.log(`[SMS not sent, SEMAPHORE_API_KEY not set] to ******${to.slice(-2)}: ${message}`);
}
