/**
 * Server actions reject with a TypeError when the phone has no signal. Left alone
 * that replaces the whole page with an error, so every action is caught with this
 * and the page keeps its last state. Anything else (redirects included) passes on.
 */
export function rethrowUnlessOffline(error: unknown): void {
  if (error instanceof TypeError || (typeof navigator !== "undefined" && !navigator.onLine)) return;
  throw error;
}

/** Runs once the phone is back online, to clear a "No internet" message. */
export function onceOnline(clear: () => void) {
  window.addEventListener("online", clear, { once: true });
}

export const NO_CONNECTION = "No internet. Check your connection, then try again.";

/** Wraps a form's server action so a dropped connection becomes a form error instead of a crash. */
export function orOffline<S>(action: (prev: S, formData: FormData) => Promise<S>, offline: (prev: S, formData: FormData) => S) {
  return async (prev: S, formData: FormData): Promise<S> => {
    try {
      return await action(prev, formData);
    } catch (error) {
      rethrowUnlessOffline(error);
      return offline(prev, formData);
    }
  };
}
