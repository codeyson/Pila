"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Re-fetches JSON from `url` every `intervalMs` while the page is visible,
 * and right away when the Customer or Staff comes back to the tab.
 * Pila's live updates for the pilot: simple, and works on any host.
 */
export function usePoll<T>(url: string, initial: T, intervalMs = 3000): [T, (next: T) => void] {
  const [data, setData] = useState(initial);
  const inFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      if (inFlight.current || document.visibilityState !== "visible") return;
      inFlight.current = true;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok && !cancelled) setData((await res.json()) as T);
      } catch {
        // Offline for a moment: keep showing the last known state.
      } finally {
        inFlight.current = false;
      }
    }
    const timer = setInterval(refresh, intervalMs);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [url, intervalMs]);

  return [data, setData];
}
