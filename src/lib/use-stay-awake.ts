"use client";

import { useEffect } from "react";

/** Keeps the screen on while `on`, where the browser allows it: a TV, or a phone whose turn is close. */
export function useStayAwake(on = true) {
  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    async function request() {
      if (document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
      const next = await navigator.wakeLock.request("screen").catch(() => null);
      if (done) next?.release();
      else lock = next;
    }
    request();
    // The browser drops the lock whenever the page is hidden.
    document.addEventListener("visibilitychange", request);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", request);
      lock?.release();
    };
  }, [on]);
}
