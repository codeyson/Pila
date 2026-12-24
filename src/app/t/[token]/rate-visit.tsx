"use client";

import { useState } from "react";
import { FaceIcon } from "@/components/icons";
import type { CustomerText } from "@/i18n/customer";
import type { Rating } from "@/queue/queue";
import { rateVisit } from "./actions";

/** After being served: how long they were in line, and one tap to say how it went. */
export function RateVisit({
  token,
  t,
  initial,
  waitedMinutes,
}: {
  token: string;
  t: CustomerText;
  initial: Rating | null;
  waitedMinutes: number | null;
}) {
  const [rating, setRating] = useState(initial);
  async function choose(next: Rating) {
    const before = rating;
    setRating(next);
    const saved = await rateVisit(token, next).catch(() => false);
    if (!saved) setRating(before);
  }
  return (
    <section className="rate" aria-labelledby="rate-title">
      {waitedMinutes !== null && waitedMinutes > 0 && <p className="rate-waited">{t.waited(waitedMinutes)}</p>}
      <h2 id="rate-title">{t.rateTitle}</h2>
      <div className="rate-faces">
        {([1, 2, 3] as const).map((mood) => (
          <button key={mood} type="button" data-mood={mood} aria-pressed={rating === mood} onClick={() => choose(mood)}>
            <FaceIcon mood={mood} />
            {t.rateNames[mood]}
          </button>
        ))}
      </div>
      <p className="field-help" role="status">
        {rating ? t.rateThanks : ""}
      </p>
    </section>
  );
}
