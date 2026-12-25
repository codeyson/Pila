"use client";

import { useEffect, useRef, useState } from "react";
import { LineView } from "@/components/line-view";
import { RollingNumber } from "@/components/rolling-number";
import { SoundIcon } from "@/components/icons";
import { KapilaFigure } from "@/kapila/figure";
import { kapilaFor } from "@/kapila/kapila";
import { announce, chime, unlockSound } from "@/lib/chime";
import { useLineMotion } from "@/lib/use-line-motion";

/**
 * A whole shop on the home page: the TV, the staff's button and one customer's
 * phone, all moving together. It plays by itself until the visitor taps Call
 * next; then it's theirs. Nothing here touches a real Queue.
 */
const MINUTES_EACH = 6;
/** The customer whose phone we see joins this many places behind the counter. */
const PLACES_BEHIND = 4;

type Shop = { serving: number; you: number };

function callNext({ serving, you }: Shop): Shop {
  const next = serving + 1;
  return { serving: next, you: next > you ? next + PLACES_BEHIND : you };
}

export function DemoShop() {
  const [shop, setShop] = useState<Shop>({ serving: 21, you: 25 });
  const [taken, setTaken] = useState(false);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    if (taken || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") setShop(callNext);
    }, 3200);
    return () => clearInterval(timer);
  }, [taken]);

  function tap() {
    const next = callNext(shop);
    setTaken(true);
    setShop(next);
    if (sound) {
      chime();
      announce(next.serving, kapilaFor(next.serving).name);
    }
  }

  async function toggleSound() {
    if (sound) return setSound(false);
    if (await unlockSound()) {
      setSound(true);
      chime();
    }
  }

  const tvLine = useRef<HTMLOListElement>(null);
  useLineMotion(tvLine);

  const { serving, you } = shop;
  const ahead = you - serving - 1;
  const called = ahead < 0;
  const upNext = [1, 2, 3, 4].map((n) => serving + n);

  return (
    <section className="demo" aria-labelledby="demo-title">
      <h2 id="demo-title" className="sr-only">
        Try it: a shop running on PilaPilot
      </h2>

      <div className="demo-tv" data-called={called} aria-hidden="true">
        <div className="demo-tv-now" key={serving}>
          <div>
            <span className="demo-tv-label">{called ? "Please go to the counter" : "Now serving"}</span>
            <strong>{serving}</strong>
          </div>
          <KapilaFigure number={serving} />
        </div>
        <ol ref={tvLine}>
          {upNext.map((n) => (
            <li key={n} data-move={n}>
              <KapilaFigure number={n} />
              {n}
            </li>
          ))}
        </ol>
      </div>

      <div className="demo-staff">
        <p className="demo-who">Your staff tap this</p>
        <button className="button button-xl" type="button" onClick={tap}>
          Call next
        </button>
        <button className="demo-sound" type="button" onClick={toggleSound} aria-pressed={sound}>
          <SoundIcon on={sound} />
          {sound ? "Sound on" : "Hear the TV call it"}
        </button>
      </div>

      <div className="demo-phone">
        <p className="demo-who">Your customer sees this</p>
        <div className="demo-screen" data-called={called} aria-hidden="true">
          <div className="ticket" data-tone={called ? "attention" : "normal"}>
            <div className="ticket-head">
              <span>Your number</span>
              <span>You&apos;re the {kapilaFor(you).name}</span>
            </div>
            <div className="ticket-body ticket-body-kapila" key={you}>
              <p className="number" data-digits={String(you).length}>
                {you}
              </p>
              <KapilaFigure number={you} />
            </div>
            <div className="ticket-cells">
              <div>
                <span className="label">Ahead of you</span>
                <strong>
                  <RollingNumber value={Math.max(0, ahead)} />
                </strong>
              </div>
              <div>
                <span className="label">Estimated wait</span>
                <strong className="cell-words">{called ? "Go now" : `${(ahead + 1) * MINUTES_EACH} min`}</strong>
              </div>
            </div>
          </div>
          {!called && <LineView serving={serving} ahead={upNext.filter((n) => n < you)} you={you} youLabel="You" />}
          {called && <p className="status">It&apos;s your turn! Please go to the counter.</p>}
        </div>
      </div>
      <p className="sr-only" role="status">
        {taken ? `Now serving ${serving}. ${called ? "It's the customer's turn." : `${ahead} ahead of the customer.`}` : ""}
      </p>
    </section>
  );
}
