import * as webpush from "web-push";
import type { Notifier, PushMessage, PushTarget } from "./notifier";
import { logSms } from "./notifier";
import { createSemaphoreSms } from "./semaphore";

/**
 * The app's Notifier: Web Push with VAPID keys from the environment
 * (npm run vapid-keys makes them), and SMS through Semaphore when
 * SEMAPHORE_API_KEY is set. Without VAPID keys, push is switched off;
 * without a Semaphore key, SMS is only logged.
 */
export function createAppNotifier(): Notifier {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT ?? "mailto:pila@example.com";
  const pushReady = Boolean(publicKey && privateKey);
  if (pushReady) webpush.setVapidDetails(subject, publicKey!, privateKey!);

  const smsKey = process.env.SEMAPHORE_API_KEY?.trim();
  const sms = smsKey
    ? createSemaphoreSms({ apiKey: smsKey, senderName: process.env.SEMAPHORE_SENDER_NAME?.trim() || undefined })
    : logSms;

  return {
    sms,
    async push(target: PushTarget, message: PushMessage) {
      if (!pushReady) {
        console.error("Push not sent: set NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY");
        return "failed";
      }
      try {
        await webpush.sendNotification(target, JSON.stringify(message), { TTL: 300, urgency: "high" });
        return "sent";
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) return "gone";
        console.error("Push failed", status ?? error);
        return "failed";
      }
    },
  };
}
