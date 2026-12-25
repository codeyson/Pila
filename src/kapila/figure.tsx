import type { ReactNode } from "react";
import { kapilaFor, type KapilaId } from "./kapila";

/**
 * The Ka-pila drawings: cut-paper shapes on a 120 by 120 stage, feet on the
 * bottom edge so a row of them stands on one floor. Colours belong to the
 * animals, so they live here and not in the page tokens.
 */

const INK = "#241c18";
const COTTON = "#fbf8f3";

/** Draws its children, and again mirrored around the middle. */
function Both({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="translate(120 0) scale(-1 1)">{children}</g>
    </>
  );
}

function Eyes({ x = 47, y = 46, r = 4 }: { x?: number; y?: number; r?: number }) {
  return (
    <g className="kp-eyes">
      <Both>
        <circle cx={x} cy={y} r={r} fill={INK} />
      </Both>
      <circle cx={x + r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill={COTTON} />
      <circle cx={120 - x + r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill={COTTON} />
    </g>
  );
}

function Eagle() {
  return (
    <>
      <path d="M30 118c-4-32 10-52 30-52s34 20 30 52Z" fill="#6b4327" />
      <path d="M44 118c-2-26 4-42 16-42s18 16 16 42Z" fill="#f5ead6" />
      <Both>
        <path className="kp-wing" d="M34 80c-14 10-16 26-12 38h14Z" fill="#4d2f1b" />
        <path d="M28 40C16 34 12 20 16 8c5 5 8 6 11 7-1-5 0-8 3-12 6 8 14 12 20 16Z" fill="#8a5a33" />
        <path d="M44 118l4-9 4 9Z" fill="#e5a52b" />
      </Both>
      <path d="M60 8c-20 0-34 16-34 36 0 18 14 30 34 30s34-12 34-30C94 24 80 8 60 8Z" fill="#c69560" />
      <Both>
        <ellipse cx="45" cy="44" rx="13" ry="14" fill="#f5ead6" />
        <circle cx="46" cy="44" r="8" fill="#7fb4cf" />
      </Both>
      <Eyes x={46} y={44} r={4.5} />
      <path d="M50 46q10-9 20 0c0 12-4 22-10 28-6-6-10-16-10-28Z" fill="#46566a" />
      <path d="M60 46v24" stroke="#2f3c4c" strokeWidth="2" />
    </>
  );
}

const FIGURES: Record<KapilaId, ReactNode> = {
  tarsier: (
    <>
      <path d="M78 104c22 4 30-14 22-30" fill="none" stroke="#8a5a33" strokeWidth="6" strokeLinecap="round" />
      <path d="M34 118c0-32 10-48 26-48s26 16 26 48Z" fill="#a8713f" />
      <ellipse cx="60" cy="104" rx="14" ry="17" fill="#e3bd8d" />
      <Both>
        <path d="M36 34C18 22 10 34 14 46c3 9 12 12 20 10Z" fill="#a8713f" />
        <path d="M32 38c-9-6-13 0-11 7 2 5 7 7 11 6Z" fill="#e8b79a" />
        <ellipse cx="44" cy="115" rx="9" ry="5" fill="#8a5a33" />
      </Both>
      <ellipse cx="60" cy="47" rx="33" ry="30" fill="#a8713f" />
      <Both>
        <circle cx="45" cy="46" r="15" fill="#f2c14b" />
      </Both>
      <Eyes x={46} y={46} r={8} />
      <path d="M56 60h8l-4 5Z" fill={INK} />
      <path d="M53 69q7 5 14 0" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  kalabaw: (
    <>
      <path d="M26 118c-2-34 12-50 34-50s36 16 34 50Z" fill="#59606b" />
      <Both>
        <path d="M40 26C22 30 8 22 6 6c-8 22 6 42 34 38Z" fill="#d9cbb0" />
        <path d="M34 42c-12-4-20 0-22 6 6 7 16 8 23 3Z" fill="#454b55" />
        <rect x="34" y="106" width="16" height="12" rx="4" fill="#363b44" />
      </Both>
      <path d="M34 40c0-14 10-22 26-22s26 8 26 22c0 18-6 46-26 46S34 58 34 40Z" fill="#6c7480" />
      <ellipse cx="60" cy="74" rx="20" ry="14" fill="#a3a9b1" />
      <Both>
        <ellipse cx="52" cy="72" rx="3" ry="4" fill={INK} />
      </Both>
      <path d="M53 82q7 4 14 0" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M52 19q8 14 16 0l-3 16q-5 5-10 0Z" fill="#454b55" />
      <Eyes x={47} y={48} />
    </>
  ),
  agila: <Eagle />,
  pawikan: (
    <>
      <Both>
        <path d="M32 84C16 80 6 90 5 106c12 2 24-2 31-10Z" fill="#5fa777" />
        <path d="M36 118c-2-8 2-14 12-14v14Z" fill="#4a8d61" />
      </Both>
      <ellipse cx="60" cy="86" rx="36" ry="32" fill="#7a5a2e" />
      <ellipse cx="60" cy="88" rx="28" ry="25" fill="#c39a4e" />
      <path d="M60 70l13 8v16l-13 8-13-8V78ZM60 63v7M73 78l12-5M73 94l10 6M47 78l-12-5M47 94l-10 6M60 102v11" fill="none" stroke="#7a5a2e" strokeWidth="3.5" strokeLinejoin="round" />
      <ellipse cx="60" cy="42" rx="26" ry="27" fill="#6fbb88" />
      <path d="M44 24q16-14 32 0-4 10-16 10T44 24Z" fill="#4a8d61" />
      <Eyes x={48} y={44} r={5} />
      <path d="M50 57q10 8 20 0" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  puspin: (
    <>
      <path d="M84 112c24 0 26-22 14-32" fill="none" stroke="#d97a2b" strokeWidth="9" strokeLinecap="round" />
      <path d="M32 118c0-32 10-48 28-48s28 16 28 48Z" fill="#ec9440" />
      <path d="M46 118c0-20 4-30 14-30s14 10 14 30Z" fill="#fdf0dc" />
      <Both>
        <path d="M28 44 24 10l26 14Z" fill="#ec9440" />
        <path d="m31 32-2-14 12 7Z" fill="#f6c6b0" />
        <path d="M34 88l12 3M33 98l11 2" stroke="#c4621b" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="46" cy="115" rx="9" ry="5" fill="#fdf0dc" />
      </Both>
      <ellipse cx="60" cy="48" rx="34" ry="29" fill="#ec9440" />
      <path d="M60 20v14M50 22l3 10M70 22l-3 10" stroke="#c4621b" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="60" cy="60" rx="15" ry="11" fill="#fdf0dc" />
      <Eyes x={45} y={47} r={5} />
      <path d="M56 55h8l-4 5Z" fill="#c2413c" />
      <path d="M52 65q4 3 8-2 4 5 8 2" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <Both>
        <path d="M38 58l-16-3M38 63l-15 3" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      </Both>
    </>
  ),
  tandang: (
    <>
      <path d="M78 100c26 4 34-18 26-40-6 4-8 10-10 14-2-6-6-8-10-8Z" fill="#1f6b58" />
      <Both>
        <path d="M50 108v8M44 118h12" stroke="#e5a52b" strokeWidth="4.5" strokeLinecap="round" />
      </Both>
      <path d="M28 88c0-18 12-28 32-28s32 10 32 28-14 26-32 26-32-8-32-26Z" fill="#a83a22" />
      <path d="M34 62c0 18 8 30 26 34 18-4 26-16 26-34Z" fill="#e6a035" />
      <path d="M40 26c-6-12 2-20 9-14 0-12 14-12 14-1 8-6 18 2 13 15Z" fill="#d2322b" />
      <circle cx="60" cy="44" r="25" fill="#f0b64a" />
      <Both>
        <ellipse cx="54" cy="66" rx="6" ry="9" fill="#d2322b" />
      </Both>
      <Eyes x={47} y={42} r={4.5} />
      <path d="M48 50q12-9 24 0L60 62Z" fill="#f7dc92" stroke="#c98a1c" strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
  butanding: (
    <>
      <path d="M60 4c8 8 10 16 10 24H50C50 20 52 12 60 4Z" fill="#2c5a7c" />
      <Both>
        <path d="M28 78C12 82 6 96 8 110c14-2 24-10 28-20Z" fill="#2c5a7c" />
        <path d="M58 104c-4 10-12 14-24 14 2-10 8-16 18-20Z" fill="#2c5a7c" />
      </Both>
      <path d="M24 60c0-24 14-38 36-38s36 14 36 38c0 28-16 52-36 52S24 88 24 60Z" fill="#3f7ea8" />
      <path d="M34 72c0-6 10-8 26-8s26 2 26 8c0 18-12 34-26 34S34 90 34 72Z" fill="#e9f0f0" />
      <Both>
        <g fill="#cfe4ee">
          <circle cx="42" cy="34" r="3" />
          <circle cx="52" cy="29" r="2.4" />
          <circle cx="34" cy="46" r="2.6" />
          <circle cx="47" cy="42" r="2.2" />
          <circle cx="57" cy="39" r="2.2" />
        </g>
        <path d="M40 90l8 2M41 97l7 1" stroke="#8fb0bd" strokeWidth="2.5" strokeLinecap="round" />
      </Both>
      <Eyes x={33} y={59} r={4} />
      <path d="M38 71q22 12 44 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  aspin: (
    <>
      <path d="M84 100c16 0 22-12 16-24" fill="none" stroke="#c98f55" strokeWidth="9" strokeLinecap="round" />
      <path d="M32 118c0-32 10-48 28-48s28 16 28 48Z" fill="#d9a066" />
      <path d="M45 118c0-22 5-34 15-34s15 12 15 34Z" fill="#fbf1e2" />
      <path d="M36 74q24 12 48 0v8q-24 12-48 0Z" fill="#c23b2e" />
      <circle cx="60" cy="88" r="5.5" fill="#f2c14b" />
      <Both>
        <path d="M36 24C22 14 12 22 14 40c1 12 8 18 16 16Z" fill="#8a5a33" />
        <ellipse cx="45" cy="115" rx="9" ry="5" fill="#fbf1e2" />
      </Both>
      <path d="M28 44c0-18 12-28 32-28s32 10 32 28c0 20-14 32-32 32S28 64 28 44Z" fill="#d9a066" />
      <path d="M52 16h16c0 16-1 22 4 32 6 14-2 26-12 26s-18-12-12-26c5-10 4-16 4-32Z" fill="#fbf1e2" />
      <Eyes x={43} y={44} r={4.5} />
      <path d="M52 52h16c0 6-4 9-8 9s-8-3-8-9Z" fill={INK} />
      <path d="M50 65q10 7 20 0" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M56 68h8v5a4 4 0 0 1-8 0Z" fill="#ea8a86" />
    </>
  ),
  tuko: (
    <>
      <path d="M80 106c22 6 32-10 22-20-7-6-15 2-9 8" fill="none" stroke="#5b8fa6" strokeWidth="7" strokeLinecap="round" />
      <path d="M36 118c0-32 8-50 24-50s24 18 24 50Z" fill="#6fa6bb" />
      <Both>
        <path d="M38 84C26 82 20 76 20 66" fill="none" stroke="#6fa6bb" strokeWidth="8" strokeLinecap="round" />
        <g fill="#6fa6bb">
          <circle cx="13" cy="62" r="4.5" />
          <circle cx="20" cy="57" r="4.5" />
          <circle cx="27" cy="61" r="4.5" />
        </g>
        <ellipse cx="44" cy="115" rx="10" ry="5" fill="#5b8fa6" />
        <g fill="#e2703a">
          <circle cx="48" cy="86" r="3.2" />
          <circle cx="56" cy="98" r="3.2" />
          <circle cx="45" cy="103" r="2.6" />
        </g>
      </Both>
      <path d="M22 46c0-18 16-28 38-28s38 10 38 28-16 26-38 26-38-8-38-26Z" fill="#7fb5c9" />
      <Both>
        <circle cx="38" cy="34" r="13" fill="#7fb5c9" />
        <circle cx="38" cy="34" r="9.5" fill="#f2c14b" />
        <ellipse cx="38" cy="34" rx="2.6" ry="8" fill={INK} />
        <circle cx="54" cy="28" r="2.8" fill="#e2703a" />
        <circle cx="32" cy="56" r="2.8" fill="#e2703a" />
      </Both>
      <path d="M32 55q28 16 56 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  maya: (
    <>
      <path d="M48 104h24l6 14H42Z" fill="#6e2f17" />
      <Both>
        <path d="M52 108v8M46 118h11" stroke="#7d8ea0" strokeWidth="4" strokeLinecap="round" />
      </Both>
      <path d="M22 74c0-26 14-42 38-42s38 16 38 42-16 38-38 38-38-12-38-38Z" fill="#b5542a" />
      <path d="M40 98c0-16 8-26 20-26s20 10 20 26c-5 9-12 14-20 14s-15-5-20-14Z" fill="#7c3318" />
      <Both>
        <path d="M24 66c-10 10-12 24-6 36 10-4 17-14 18-28Z" fill="#8f3f1e" />
      </Both>
      <path d="M60 12c-20 0-31 13-31 30 0 16 13 27 31 27s31-11 31-27c0-17-11-30-31-30Z" fill="#2e2622" />
      <Both>
        <circle cx="45" cy="40" r="7.5" fill="#5a4a41" />
      </Both>
      <Eyes x={45} y={40} r={5} />
      <path d="M46 48q14-10 28 0L60 64Z" fill="#a9bccb" />
      <path d="M46 48q14 7 28 0" fill="none" stroke="#71869a" strokeWidth="2" />
    </>
  ),
  pilandok: (
    <>
      <Both>
        <path d="M46 92v22" stroke="#7b4422" strokeWidth="7" strokeLinecap="round" />
        <path d="M42 118l1-7h7l1 7Z" fill={INK} />
      </Both>
      <path d="M32 90c0-16 10-26 28-26s28 10 28 26c0 12-10 18-28 18s-28-6-28-18Z" fill="#b06a35" />
      <path d="M46 72l14 24 14-24Z" fill="#fbf1e2" />
      <path d="M55 74l5 9 5-9Z" fill="#7b4422" />
      <Both>
        <path d="M38 30C24 14 12 16 10 24c2 14 12 22 24 22Z" fill="#b06a35" />
        <path d="M33 32c-8-8-15-9-17-6 2 8 8 13 15 14Z" fill="#f0c5a8" />
      </Both>
      <path d="M32 40c0-14 11-22 28-22s28 8 28 22c0 10-6 16-12 24-5 7-9 12-16 12s-11-5-16-12c-6-8-12-14-12-24Z" fill="#c27a41" />
      <path d="M54 18h12l-3 26h-6Z" fill="#7b4422" />
      <path d="M50 62c0-6 4-9 10-9s10 3 10 9c0 8-5 14-10 14s-10-6-10-14Z" fill="#fbf1e2" />
      <Eyes x={43} y={43} r={6} />
      <ellipse cx="60" cy="60" rx="6" ry="4" fill={INK} />
      <path d="M54 68q6 4 12 0" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  paniki: (
    <>
      <Both>
        <path d="M44 74C26 56 8 62 2 84c8-2 11 2 13 8 5-5 11-4 14 3 5-5 10-4 15 1Z" fill="#4b3946" />
        <path d="M44 76C30 66 18 68 8 78M44 80c-8-2-18 2-27 11M44 84c-6 0-10 4-14 10" fill="none" stroke="#6b5464" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M52 108v8M47 118h9" stroke="#33262f" strokeWidth="4" strokeLinecap="round" />
      </Both>
      <ellipse cx="60" cy="86" rx="20" ry="26" fill="#6a4a35" />
      <Both>
        <path d="M38 34 32 8q14 4 20 16Z" fill="#33262f" />
      </Both>
      <circle cx="60" cy="46" r="28" fill="#6a4a35" />
      <path d="M32 44c0-17 12-27 28-27s28 10 28 27c-7-8-16-11-28-11s-21 3-28 11Z" fill="#e8a838" />
      <path d="M40 66q20 16 40 0-4 16-20 16T40 66Z" fill="#e8a838" />
      <Eyes x={48} y={47} r={5} />
      <ellipse cx="60" cy="59" rx="12" ry="8.5" fill="#8a6a53" />
      <ellipse cx="60" cy="55" rx="5" ry="3.4" fill={INK} />
      <path d="M53 62q7 4 14 0" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
};

/** The Ka-pila for a Number. Decorative unless given a `label`. */
export function KapilaFigure({ number, label, className = "" }: { number: number; label?: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`kapila ${className}`}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {FIGURES[kapilaFor(number).id]}
    </svg>
  );
}

/**
 * The mascot: the Philippine eagle in a pilot's cap, showing everyone to their turn.
 * The Agila people get as their Ka-pila never wears the cap, so the two aren't confused.
 */
export function PilotFigure({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 -18 120 136" className={`kapila pilot ${className}`} aria-hidden="true">
      <Eagle />
      <PilotCap />
    </svg>
  );
}

/** The mascot's head alone, for the wordmark and the app icon. */
export function PilotMark() {
  return (
    <svg viewBox="8 -20 104 104" className="pilot-mark" aria-hidden="true">
      <Eagle />
      <PilotCap />
    </svg>
  );
}

function PilotCap() {
  return (
    <g className="kp-cap">
      <path d="M24 20C12 2 28-15 60-15S108 2 96 20C84 14 73 12 60 12S36 14 24 20Z" fill="#047857" />
      <path d="M24 20C36 14 47 12 60 12s24 2 36 8l-1 9C84 23 73 21 60 21s-24 2-35 8Z" fill="#241c18" />
      <path d="M29 27c10-4 20-6 31-6s21 2 31 6c3 6-1 9-6 8-8-4-16-5-25-5s-17 1-25 5c-5 1-9-2-6-8Z" fill="#3a2f29" />
      <Both>
        <path d="M56 0C48-5 40-5 33-1c5 1 7 3 9 5 5 2 9 1 14-1Z" fill="#f2c14b" />
      </Both>
      <circle cx="60" cy="1" r="6.5" fill="#f2c14b" />
      <path d="M60-3l1.3 2.7 3 .4-2.2 2 .6 3L60 3.6l-2.7 1.5.6-3-2.2-2 3-.4Z" fill="#047857" />
    </g>
  );
}
