/**
 * How Pila reaches a Customer's phone. The Queue module decides *when*; a
 * Notifier only delivers. Tests use the fake; the app picks a real adapter.
 */
export interface Notifier {
  /** Sends one SMS. `to` is an E.164 Philippine mobile number, e.g. +639171234567. */
  sms(to: string, message: string): Promise<void>;
}

export interface SentSms {
  to: string;
  message: string;
}

/** Records messages instead of sending them. */
export function createFakeNotifier(): Notifier & { sent: SentSms[] } {
  const sent: SentSms[] = [];
  return {
    sent,
    async sms(to, message) {
      sent.push({ to, message });
    },
  };
}

/** Until an SMS provider is chosen (issue #4): log what would be sent. */
export function createLogNotifier(): Notifier {
  return {
    async sms(to, message) {
      console.log(`[SMS not sent, no provider yet] to ${to.slice(0, -4)}****: ${message}`);
    },
  };
}
