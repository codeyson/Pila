/**
 * Sends SMS through Semaphore (semaphore.co), a Philippine SMS gateway that
 * reaches Globe, Smart, Sun and DITO. One 160-character text costs 1 credit.
 * API: POST https://api.semaphore.co/api/v4/messages (apikey, number, message, sendername).
 */

export const SEMAPHORE_URL = "https://api.semaphore.co/api/v4/messages";

export interface SemaphoreConfig {
  apiKey: string;
  /** An approved Sender Name; left out, Semaphore uses the account's default. */
  senderName?: string;
  /** Injected in tests. */
  fetch?: typeof fetch;
}

/** +639171234567 → 639171234567, the form Semaphore expects. */
export function toSemaphoreNumber(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  if (!/^639\d{9}$/.test(digits)) throw new Error("Not a Philippine mobile number");
  return digits;
}

export function createSemaphoreSms({ apiKey, senderName, fetch: doFetch = fetch }: SemaphoreConfig) {
  return async function sms(to: string, message: string): Promise<void> {
    const body = new URLSearchParams({ apikey: apiKey, number: toSemaphoreNumber(to), message });
    if (senderName) body.set("sendername", senderName);

    const response = await doFetch(SEMAPHORE_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = undefined;
    }

    // Success is a JSON array with one entry per message. Anything else
    // (a field-error object, a plain error string) means nothing was sent.
    if (!response.ok || !Array.isArray(data)) {
      throw new Error(`Semaphore refused the SMS (HTTP ${response.status}): ${text.slice(0, 200)}`);
    }
    const failed = data.find((m: { status?: string }) => m?.status === "Failed" || m?.status === "Refunded");
    if (failed) throw new Error(`Semaphore could not send the SMS (status ${failed.status})`);
  };
}
