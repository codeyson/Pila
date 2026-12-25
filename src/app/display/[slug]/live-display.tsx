"use client";

import { useEffect, useRef, useState } from "react";
import type { QueueStatus } from "@/queue/queue";
import { announce, chime, unlockSound } from "@/lib/chime";
import { useLineMotion } from "@/lib/use-line-motion";
import { usePoll } from "@/lib/use-poll";
import { useStayAwake } from "@/lib/use-stay-awake";
import { OfflineNote } from "@/components/offline-note";
import { Banderitas } from "@/components/banderitas";
import { BackLink } from "@/components/back-link";
import { ShopName } from "@/components/shop-name";
import { ExpandIcon, SoundIcon } from "@/components/icons";
import { TAGLINE } from "@/lib/brand";
import { KapilaFigure, PilotFigure } from "@/kapila/figure";
import { kapilaFor } from "@/kapila/kapila";

/** How long a call fills the whole TV before it goes back to the board. */
const CALL_MS = 8000;
/** Its last moments, while it lifts off the board and the line below steps forward. */
const LIFT_MS = 450;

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
  const [status, , staleSince] = usePoll<QueueStatus>(`/api/display/${encodeURIComponent(slug)}`, initial, 2000);
  const [sound, setSound] = useState(false);
  const { calling, lifting, lifts } = useCall(status, sound);
  const line = useRef<HTMLOListElement>(null);
  useLineMotion(line);
  useStayAwake();
  const { nowServing, waitingCount } = status;
  // Three-digit Numbers are wider, so one fewer fits along the bottom.
  const upNext = status.upNext.slice(0, status.upNext.some((n) => n > 99) ? 4 : 5);

  const idleText = !status.isOpen && waitingCount === 0
    ? "See you tomorrow"
    : waitingCount > 0
      ? "We’ll call the next number soon"
      : "Scan to get the first number";

  async function toggleSound() {
    if (sound) return setSound(false);
    if (await unlockSound()) {
      setSound(true);
      chime();
    }
  }

  return (
    <div className="tv">
      <OfflineNote since={staleSince} text={(time) => `No internet. Last updated ${time}.`} />
      <header className="tv-header">
        <ShopName name={status.businessName} className="tv-business" />
        <div className="tv-tools">
          {backHref && <BackLink href={backHref} label="Dashboard" />}
          <button type="button" onClick={toggleSound} aria-pressed={sound}>
            <SoundIcon on={sound} />
            {sound ? "Sound on" : "Turn on sound"}
          </button>
          <button type="button" onClick={toggleFullscreen}>
            <ExpandIcon />
            Full screen
          </button>
        </div>
        <Clock />
      </header>
      <section className="tv-now" aria-live="polite" aria-atomic="true">
        {nowServing === null ? (
          <>
            <div>
              <p className="tv-idle">{idleText}</p>
              <p className="tv-tagline">{TAGLINE}</p>
            </div>
            <div className="tv-kapila">
              <PilotFigure />
            </div>
          </>
        ) : (
          <>
            <div>
              <p className="tv-label">Now serving</p>
              {/* key restarts the highlight animation each time the Number changes */}
              <p className="tv-number" key={nowServing} data-digits={String(nowServing).length}>
                {nowServing}
              </p>
            </div>
            <figure className="tv-kapila" key={`kapila-${nowServing}-${lifts}`}>
              <KapilaFigure number={nowServing} />
              <figcaption>{kapilaFor(nowServing).name}</figcaption>
            </figure>
          </>
        )}
      </section>
      <aside className="tv-join">
        {status.isOpen ? (
          <>
            {/* The SVG comes from our own QR generator, not from user input. */}
            <div className="tv-qr" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="tv-join-title">Scan to get a number</p>
            <p className="tv-join-sub">Then wait anywhere. No app needed.</p>
            <p className="tv-url">{joinUrl.replace(/^https?:\/\//, "")}</p>
          </>
        ) : (
          <p className="tv-join-title">The line is closed for today.</p>
        )}
      </aside>
      <footer className="tv-next">
        <p className="tv-label">{upNext.length > 0 ? "Next" : "Nobody is waiting"}</p>
        {/* The line moved behind the call, so it steps forward as the call lifts, when people can see it. */}
        <ol key={lifts} ref={line} data-stepping={lifts > 0}>
          {upNext.map((n) => (
            <li key={n} data-move={n}>
              <KapilaFigure number={n} />
              <span>{n}</span>
              {status.upNextPriority.includes(n) && <small>Priority</small>}
            </li>
          ))}
        </ol>
        {waitingCount > upNext.length && <p className="tv-more">+{waitingCount - upNext.length}</p>}
      </footer>
      {calling !== null && (
        <div className="tv-call" role="presentation" key={status.rungAt} data-lifting={lifting}>
          <Banderitas />
          <KapilaFigure number={calling} />
          <div>
            <p className="tv-call-number" data-digits={String(calling).length}>
              {calling}
            </p>
            <p className="tv-call-name">{kapilaFor(calling).name}</p>
            <p className="tv-call-lead">Please go to the counter</p>
          </div>
        </div>
      )}
    </div>
  );
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

/**
 * The Number being called right now, for a few seconds after each new ring; otherwise null.
 * `lifts` counts the calls that have started to lift, so the board can replay its entrance.
 */
function useCall(status: QueueStatus, sound: boolean): { calling: number | null; lifting: boolean; lifts: number } {
  const { nowServing, rungAt } = status;
  const [call, setCall] = useState<{ number: number; rungAt: string } | null>(null);
  const [lifts, setLifts] = useState(0);
  const [liftingRing, setLiftingRing] = useState<string | null>(null);
  // Undo brings back an older ring; only a newer one is a call.
  const latest = useRef(rungAt ?? "");
  const soundOn = useRef(sound);
  useEffect(() => {
    soundOn.current = sound;
  }, [sound]);

  useEffect(() => {
    if (nowServing === null || !rungAt || rungAt <= latest.current) return;
    latest.current = rungAt;
    const show = setTimeout(() => setCall({ number: nowServing, rungAt }), 0);
    if (soundOn.current) {
      chime();
      announce(nowServing, kapilaFor(nowServing).name);
    }
    return () => clearTimeout(show);
  }, [nowServing, rungAt]);

  useEffect(() => {
    if (!call) return;
    const lift = setTimeout(() => {
      setLiftingRing(call.rungAt);
      setLifts((n) => n + 1);
    }, CALL_MS - LIFT_MS);
    const hide = setTimeout(() => setCall(null), CALL_MS);
    return () => {
      clearTimeout(lift);
      clearTimeout(hide);
    };
  }, [call]);

  // If Staff already moved on (served, skipped or undone), drop the old call at once.
  const current = call && call.number === nowServing ? call : null;
  return { calling: current?.number ?? null, lifting: current !== null && current.rungAt === liftingRing, lifts };
}

/** The wall clock. Starts on the client, so the server never renders a stale time. */
function Clock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }));
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 5000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  return <p className="tv-clock">{time}</p>;
}
