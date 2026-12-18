"use client";

import { useEffect, useState } from "react";
import { BellIcon } from "@/components/icons";
import type { PushTarget } from "@/notify/notifier";
import { savePushSubscription } from "./actions";

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

type State = "unsupported" | "idle" | "working" | "on" | "denied" | "failed";

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** "Notify me": asks for notification permission and subscribes this browser to the Ticket. */
export function NotifyButton({ token }: { token: string }) {
  const [state, setState] = useState<State>("unsupported");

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

  if (state === "unsupported") return null;
  if (state === "on") {
    return (
      <p className="hint">
        <BellIcon />
        Notifications are on. We&apos;ll alert you each time a number is called.
      </p>
    );
  }
  if (state === "denied") {
    return (
      <p className="hint">
        <BellIcon />
        Notifications are blocked in your browser settings. Keep this page open to follow your place.
      </p>
    );
  }
  return (
    <>
      <button className="button button-secondary" type="button" onClick={enable} disabled={state === "working"}>
        <BellIcon />
        {state === "working" ? "Turning on…" : "Notify me when the line moves"}
      </button>
      {state === "failed" && (
        <p className="field-error" role="alert">
          Couldn&apos;t turn on notifications on this phone. Keep this page open instead.
        </p>
      )}
    </>
  );
}
