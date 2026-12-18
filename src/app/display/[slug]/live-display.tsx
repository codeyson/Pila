"use client";

import type { QueueStatus } from "@/queue/queue";
import { usePoll } from "@/lib/use-poll";
import { BackLink } from "@/components/back-link";

export function LiveDisplay({
  slug,
  initial,
  qr,
  joinUrl,
  backHref,
}: {
  slug: string;
  initial: QueueStatus;
  qr: string;
  joinUrl: string;
  backHref: string | null;
}) {
  const [status] = usePoll<QueueStatus>(`/api/display/${encodeURIComponent(slug)}`, initial, 3000);

  return (
    <div className="tv">
      {backHref && <BackLink href={backHref} label="Dashboard" className="tv-back" />}
      <header className="tv-header">
        <span className="tv-brand">Pila</span>
        <h1 className="tv-business">{status.businessName}</h1>
      </header>
      <section className="tv-now" aria-live="polite" aria-atomic="true">
        <p className="tv-label">Now serving</p>
        {/* key restarts the highlight animation each time the Number changes */}
        {status.nowServing === null ? (
          <p className="tv-idle">Please wait for your number</p>
        ) : (
          <p className="tv-number" key={status.nowServing}>
            {status.nowServing}
          </p>
        )}
        <p className="tv-waiting">
          {status.waitingCount === 1 ? "1 person waiting" : `${status.waitingCount} people waiting`}
        </p>
      </section>
      <aside className="tv-join">
        {status.isOpen ? (
          <>
            {/* The SVG comes from our own QR generator, not from user input. */}
            <div className="tv-qr" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="tv-join-title">Scan to get a number</p>
            <p className="tv-join-sub">No app needed. We&apos;ll tell you when it&apos;s almost your turn.</p>
            <p className="tv-url">{joinUrl.replace(/^https?:\/\//, "")}</p>
          </>
        ) : (
          <p className="tv-join-title">The line is closed for today.</p>
        )}
      </aside>
    </div>
  );
}
