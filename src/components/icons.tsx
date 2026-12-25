// Inline SVG icons (Lucide-style strokes). Decorative: hidden from screen readers.

import { PilotMark } from "@/kapila/figure";
import { BRAND } from "@/lib/brand";

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function BellIcon() {
  return (
    <svg {...base}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

export function BookmarkIcon() {
  return (
    <svg {...base}>
      <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" />
    </svg>
  );
}

export function Brand() {
  return (
    <p className="brand">
      <PilotMark />
      {BRAND}
    </p>
  );
}

export function ChevronLeftIcon() {
  return (
    <svg {...base}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg {...base} strokeWidth={3}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function QrIcon() {
  return (
    <svg {...base}>
      <rect width="5" height="5" x="3" y="3" rx="1" />
      <rect width="5" height="5" x="16" y="3" rx="1" />
      <rect width="5" height="5" x="3" y="16" rx="1" />
      <path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1" />
    </svg>
  );
}

/** The shop's counter, where the line starts. */
export function CounterIcon() {
  return (
    <svg {...base}>
      <path d="M3 11h18M5 11v9h14v-9M9 20v-5h6v5M4 11l1.5-6h13L20 11" />
    </svg>
  );
}

export function ClockIcon() {
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg {...base}>
      <path d="M11 5 6 9H3v6h3l5 4Z" />
      {on ? <path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}
    </svg>
  );
}

export function ExpandIcon() {
  return (
    <svg {...base}>
      <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
    </svg>
  );
}

export function OfflineIcon() {
  return (
    <svg {...base}>
      <path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.8a10 10 0 0 1 5-2.7M19 12.8a10 10 0 0 0-2.3-1.7M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-11.3-3.8M12 20v.01" />
    </svg>
  );
}

export function ShareIcon() {
  return (
    <svg {...base}>
      <path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg {...base}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/** A face for "How was it?": 1 not great, 2 okay, 3 great. */
export function FaceIcon({ mood }: { mood: 1 | 2 | 3 }) {
  const mouth = { 1: "M8 16.5q4-3.5 8 0", 2: "M8 15.5h8", 3: "M7.5 14q4.5 5 9 0" }[mood];
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="9.5" />
      <path d={mouth} />
      <path d="M8.75 9.5v.5M15.25 9.5v.5" strokeWidth={2.75} />
    </svg>
  );
}
