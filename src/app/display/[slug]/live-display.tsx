"use client";

import { useEffect, useRef, useState } from "react";
import type { QueueStatus } from "@/queue/queue";
import { announce, chime, unlockSound } from "@/lib/chime";
import { usePoll } from "@/lib/use-poll";
import { BackLink } from "@/components/back-link";
import { ShopName } from "@/components/shop-name";
import { ExpandIcon, SoundIcon } from "@/components/icons";
import { KapilaFigure } from "@/kapila/figure";
import { kapilaFor } from "@/kapila/kapila";

/** How long a call fills the whole TV before it goes back to the board. */
const CALL_MS = 8000;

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
  const [status] = usePoll<QueueStatus>(`/api/display/${encodeURIComponent(slug)}`, initial, 2000);
  const [sound, setSound] = useState(false);
  const calling = useCall(status, sound);
  useStayAwake();
  const { nowServing, waitingCount } = status;
  // Three-digit Numbers are wider, so one fewer fits along the bottom.
  const upNext = status.upNext.slice(0, status.upNext.some((n) => n > 99) ? 4 : 5);

  async function toggleSound() {
    if (sound) return setSound(false);
    if (await unlockSound()) {
      setSound(true);
      chime();
    }
  }

  return (
    <div className="tv">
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
          <p className="tv-idle">
            {waitingCount > 0 ? "We’ll call the next number soon" : "Scan to get the first number"}
          </p>
        ) : (
          <>
            <div>
              <p className="tv-label">Now serving</p>
              {/* key restarts the highlight animation each time the Number changes */}
              <p className="tv-number" key={nowServing} data-digits={String(nowServing).length}>
                {nowServing}
              </p>
            </div>
            <figure className="tv-kapila" key={`kapila-${nowServing}`}>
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
        <ol>
          {upNext.map((n) => (
            <li key={n}>
              <KapilaFigure number={n} />
              <span>{n}</span>
              {status.upNextPriority.includes(n) && <small>Priority</small>}
            </li>
          ))}
        </ol>
        {waitingCount > upNext.length && <p className="tv-more">+{waitingCount - upNext.length}</p>}
      </footer>
      {calling !== null && (
        <div className="tv-call" role="presentation" key={status.rungAt}>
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

/** Keeps a tablet or laptop used as the TV from going to sleep, where the browser allows it. */
function useStayAwake() {
  useEffect(() => {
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
  }, []);
}

/** The Number being called right now, for a few seconds after each new ring; otherwise null. */
function useCall(status: QueueStatus, sound: boolean): number | null {
  const { nowServing, rungAt } = status;
  const [call, setCall] = useState<{ number: number; rungAt: string } | null>(null);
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
    const hide = setTimeout(() => setCall(null), CALL_MS);
    return () => clearTimeout(hide);
  }, [call]);

  // If Staff already moved on (served, skipped or undone), drop the old call at once.
  return call && call.number === nowServing ? call.number : null;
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
