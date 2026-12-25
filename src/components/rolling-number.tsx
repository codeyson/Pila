"use client";

import { useState } from "react";

/** A count that rolls over like a counter when it changes. The new value is there from the first frame. */
export function RollingNumber({ value }: { value: number }) {
  const [shown, setShown] = useState<{ now: number; was: number | null }>({ now: value, was: null });
  if (shown.now !== value) setShown({ now: value, was: shown.now });
  const { now, was } = shown;
  return (
    <span className="roll" data-rolled={was !== null}>
      <span key={now}>{now}</span>
      {was !== null && (
        <span key={`was-${was}`} className="roll-was" aria-hidden="true">
          {was}
        </span>
      )}
    </span>
  );
}
