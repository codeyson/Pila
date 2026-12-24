"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Re-fetches JSON from `url` every `intervalMs` while the page is visible,
 * and right away when the Customer or Staff comes back to the tab.
 * The third value is when the shown data was fetched, but only once updates
 * start failing; null while all is well. A signed-out page reloads itself.
 * Pila's live updates for the pilot: simple, and works on any host.
 */
export function usePoll<T>(url: string, initial: T, intervalMs = 3000): [T, (next: T) => void, number | null] {
  const [data, setData] = useState(initial);
  const [staleSince, setStaleSince] = useState<number | null>(null);
  const inFlight = useRef(false);
  // Counts what an action set directly, so a slower poll that started before it can't undo it.
  const version = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let freshAt = Date.now();
    let failures = 0;
    // One missed update is normal on mobile data; two in a row is worth saying.
    const failed = () => {
      failures += 1;
      if (!cancelled && (failures >= 2 || !navigator.onLine)) setStaleSince(freshAt);
    };
    async function refresh() {
      if (inFlight.current || document.visibilityState !== "visible") return;
      inFlight.current = true;
      const startedAt = version.current;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok) {
          const next = (await res.json()) as T;
          freshAt = Date.now();
          failures = 0;
          if (!cancelled) setStaleSince(null);
          if (!cancelled && version.current === startedAt) setData(next);
        } else if (res.status === 401) {
          // Signed out elsewhere (e.g. the Staff PIN changed): the page itself asks to sign in again.
          window.location.reload();
        } else {
          failed();
        }
      } catch {
        // Keep showing the last known state, and say so.
        failed();
      } finally {
        inFlight.current = false;
      }
    }
    const timer = setInterval(refresh, intervalMs);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [url, intervalMs]);

  const set = useCallback((next: T) => {
    version.current += 1;
    setData(next);
  }, []);
  return [data, set, staleSince];
}
