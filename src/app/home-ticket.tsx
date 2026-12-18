"use client";

import { useEffect, useState } from "react";

/**
 * The home page's signature: the Ticket a customer holds, counting down to their turn.
 * Built from the real Ticket's markup and styles; it is a demo, so it is hidden from
 * screen readers (the figure's caption says what it shows) and never announces.
 */
const STEPS = [
  { ahead: 3, serving: 21 },
  { ahead: 2, serving: 22 },
  { ahead: 1, serving: 23 },
  { ahead: 0, serving: 24 },
  { ahead: -1, serving: 25 },
] as const;
const NUMBER = 25;

function message(ahead: number) {
  if (ahead < 0) return "It's your turn! Please go to the counter.";
  if (ahead === 0) return "You're next. Stay close to the counter.";
  return ahead === 1 ? "1 person is ahead of you." : `${ahead} people are ahead of you.`;
}

export function HomeTicket() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 2200);
    return () => clearInterval(timer);
  }, []);
  const { ahead, serving } = STEPS[step];
  const called = ahead < 0;

  return (
    <figure className="hero-ticket">
      <div aria-hidden="true">
        <div className="ticket" data-tone={called ? "attention" : "normal"}>
          <div className="ticket-head">
            <span>Your number</span>
            <span className="figure">Today</span>
          </div>
          <div className="ticket-body">
            <p className="number">{NUMBER}</p>
          </div>
          {!called && (
            <dl className="ticket-cells">
              <div>
                <dt>Now serving</dt>
                <dd>{serving}</dd>
              </div>
              <div>
                <dt>Ahead of you</dt>
                <dd>{ahead}</dd>
              </div>
            </dl>
          )}
        </div>
        <p className="status" data-called={called || undefined}>
          {message(ahead)}
        </p>
      </div>
      <figcaption className="sr-only">
        A customer&apos;s Ticket page: their number, who is being served, and how many people are ahead.
      </figcaption>
    </figure>
  );
}
