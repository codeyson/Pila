"use client";

import { useEffect, useState } from "react";
import { BellIcon } from "@/components/icons";
import { customerText, type Lang } from "@/i18n/customer";
import { alertHelp } from "@/lib/alert-help";
import type { PushTarget } from "@/notify/notifier";
import { savePushSubscription } from "./actions";

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();

/** Set once this browser has working alerts, so later Tickets turn them on by themselves. */
const WANTED = "pila:alerts";

type State = "checking" | "unsupported" | "open_browser" | "home_screen" | "idle" | "working" | "on" | "tested" | "denied" | "failed";

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** This browser's push subscription, made with the app's current key. */
async function subscribe(fresh: boolean): Promise<PushTarget> {
  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const key = urlBase64ToUint8Array(publicKey!);
  let subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    const madeWith = new Uint8Array(subscription.options.applicationServerKey ?? new ArrayBuffer(0));
    const sameKey = madeWith.length === key.length && madeWith.every((byte, i) => byte === key[i]);
    if (fresh || !sameKey) {
      await subscription.unsubscribe();
      subscription = null;
    }
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  return subscription.toJSON() as PushTarget;
}

/** "Notify me": asks for notification permission and subscribes this browser to the Ticket. */
export function NotifyButton({ token, lang }: { token: string; lang: Lang }) {
  const t = customerText(lang);
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    const supported = Boolean(publicKey) && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    let current = true;
    async function check() {
      if (!supported) return (publicKey && alertHelp(navigator.userAgent, navigator.maxTouchPoints)) || "unsupported";
      if (Notification.permission === "denied") return "denied";
      if (Notification.permission !== "granted" || localStorage.getItem(WANTED) !== "on") return "idle";
      // They turned alerts on before, so a new Ticket gets them without another tap.
      try {
        return (await savePushSubscription(token, await subscribe(false), false)) ? "on" : "idle";
      } catch {
        return "idle";
      }
    }
    check().then((next) => current && setState(next));
    return () => {
      current = false;
    };
  }, [token]);

  async function enable() {
    setState("working");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "idle");
        return;
      }
      // The first alert proves the whole way to the phone works. An old subscription can be dead, so try a new one once.
      const saved =
        (await savePushSubscription(token, await subscribe(false), true)) ||
        (await savePushSubscription(token, await subscribe(true), true));
      if (!saved) throw new Error("not saved");
      localStorage.setItem(WANTED, "on");
      setState("tested");
    } catch {
      setState("failed");
    }
  }

  if (state === "checking") return null;
  // No alerts here: say how to get them, or that the open page is the alert.
  if (state === "unsupported" || state === "open_browser" || state === "home_screen") {
    return (
      <p className="hint">
        <BellIcon />
        {state === "open_browser" ? t.notifyOpenBrowser : state === "home_screen" ? t.notifyHomeScreen : t.notifyUnsupported}
      </p>
    );
  }
  if (state === "on" || state === "tested") {
    return (
      <p className="hint" role="status">
        <BellIcon />
        {state === "tested" ? t.notifyTested : t.notifyOn}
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
