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

export interface Notifier {
  /** Sends one SMS. `to` is an E.164 Philippine mobile number, e.g. +639171234567. */
  sms(to: string, message: string): Promise<void>;
  /** "gone" means the browser dropped the subscription; stop using it. */
  push(target: PushTarget, message: PushMessage): Promise<"sent" | "gone">;
}

export interface SentSms {
  to: string;
  message: string;
}

/** Records messages instead of sending them. Endpoints in goneEndpoints answer "gone". */
export function createFakeNotifier(): Notifier & {
  sent: SentSms[];
  pushed: { to: string; message: PushMessage }[];
  goneEndpoints: Set<string>;
} {
  const sent: SentSms[] = [];
  const pushed: { to: string; message: PushMessage }[] = [];
  const goneEndpoints = new Set<string>();
  return {
    sent,
    pushed,
    goneEndpoints,
    async sms(to, message) {
      sent.push({ to, message });
    },
    async push(target, message) {
      pushed.push({ to: target.endpoint, message });
      return goneEndpoints.has(target.endpoint) ? "gone" : "sent";
    },
  };
}

/** When SEMAPHORE_API_KEY is not set (local dev, previews): log what would be sent. */
export async function logSms(to: string, message: string) {
  // Only the last 2 digits, so logs don't hold Customers' phone numbers.
  console.log(`[SMS not sent, SEMAPHORE_API_KEY not set] to ******${to.slice(-2)}: ${message}`);
}
