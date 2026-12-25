"use client";

import { useEffect, useState } from "react";
import { BellIcon } from "@/components/icons";
import { customerText, type Lang } from "@/i18n/customer";
import type { PushTarget } from "@/notify/notifier";
import { savePushSubscription } from "./actions";

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

type State = "checking" | "unsupported" | "idle" | "working" | "on" | "denied" | "failed";

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** "Notify me": asks for notification permission and subscribes this browser to the Ticket. */
export function NotifyButton({ token, lang }: { token: string; lang: Lang }) {
  const t = customerText(lang);
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    const supported = Boolean(publicKey) && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const next: State = !supported
      ? "unsupported"
      : Notification.permission === "denied"
        ? "denied"
        : localStorage.getItem(`pila:push:${token}`) === "on" && Notification.permission === "granted"
          ? "on"
          : "idle";
    const t = setTimeout(() => setState(next), 0);
    return () => clearTimeout(t);
  }, [token]);

  async function enable() {
    setState("working");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "idle");
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey!),
        }));
      const saved = await savePushSubscription(token, subscription.toJSON() as PushTarget);
      if (!saved) throw new Error("not saved");
      localStorage.setItem(`pila:push:${token}`, "on");
      setState("on");
    } catch {
      setState("failed");
    }
  }

  if (state === "checking") return null;
  // iPhone browsers and old phones: the open page is the alert.
  if (state === "unsupported") {
    return (
      <p className="hint">
        <BellIcon />
        {t.notifyUnsupported}
      </p>
    );
  }
  if (state === "on") {
    return (
      <p className="hint">
        <BellIcon />
        {t.notifyOn}
      </p>
    );
  }
  if (state === "denied") {
    return (
      <p className="hint">
        <BellIcon />
        {t.notifyDenied}
      </p>
    );
  }
  return (
    <>
      <button className="button" type="button" onClick={enable} disabled={state === "working"}>
        <BellIcon />
        {state === "working" ? t.notifyTurningOn : t.notifyMe}
      </button>
      {state === "failed" && (
        <p className="field-error" role="alert">
          {t.notifyFailed}
        </p>
      )}
    </>
  );
}
