"use client";

import { OfflineIcon } from "./icons";

/** Shown while live updates fail, so nobody trusts a line that stopped moving. */
export function OfflineNote({ since, text }: { since: number | null; text: (time: string) => string }) {
  return (
    <div role="status">
      {since !== null && (
        <p className="offline">
          <OfflineIcon />
          {text(new Date(since).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }))}
        </p>
      )}
    </div>
  );
}

export const offlineText = (time: string) => `No internet. This is the line as of ${time}. It updates once you're back online.`;
