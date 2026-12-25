import type { Access } from "@/queue/access";
import { PRICE_LINE } from "@/lib/pricing";

function formatDay(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** How to pay: PILA_PAYMENT_NOTE (e.g. the GCash number) if set. */
function HowToPay() {
  const note = process.env.PILA_PAYMENT_NOTE;
  return (
    <p>
      Pay {PRICE_LINE} by GCash{note ? <>: {note}</> : null}. Then message the PilaPilot team and we&apos;ll mark it paid.
    </p>
  );
}

/** Trial days left, the 3-day warning, or the lock (CONTEXT.md: Trial, Paid until). */
export function SubscriptionNotice({ access }: { access: Access }) {
  if (access.state === "unlimited" || !access.lastOpenDay) return null;
  if (access.state === "locked") {
    return (
      <div className="notice" data-tone="locked" role="alert">
        <p className="notice-title">
          Your queue is paused. Pay via GCash to continue.
        </p>
        <p>Customers can&apos;t join and the line can&apos;t open until your payment is marked.</p>
        <HowToPay />
      </div>
    );
  }
  const last = formatDay(access.lastOpenDay);
  if (access.warn) {
    const what = access.state === "trial" ? "Your free trial ends soon." : "Your payment is due.";
    return (
      <div className="notice" data-tone="warn" role="status">
        <p className="notice-title">{what}</p>
        <p>
          Your queue runs until {last}
          {access.daysLeft === 0 ? " (today)" : ""}. After that it pauses until you pay.
        </p>
        <HowToPay />
      </div>
    );
  }
  if (access.state === "trial") {
    return (
      <p className="notice">
        <strong>Free trial: {access.daysLeft} days left</strong> (until {last}). Then {PRICE_LINE}.
      </p>
    );
  }
  return null;
}
