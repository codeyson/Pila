"use client";

import { useEffect, useRef } from "react";
import { Banderitas } from "@/components/banderitas";
import type { CustomerText } from "@/i18n/customer";
import { KapilaFigure } from "@/kapila/figure";

/** The whole screen turns orange when the Customer is called, so it can be read, or shown, from across the shop. */
export function YourTurn({ number, t, onAnswer }: { number: number; t: CustomerText; onAnswer: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog ref={dialog} className="your-turn" aria-labelledby="your-turn-title" onCancel={onAnswer}>
      <div className="your-turn-rings" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <Banderitas />
      <KapilaFigure number={number} />
      <p className="your-turn-number">{number}</p>
      <h2 id="your-turn-title">{t.calledTitle}</h2>
      <p className="your-turn-lead">{t.calledLead}</p>
      <button className="button button-secondary" type="button" onClick={onAnswer} autoFocus>
        {t.calledOk}
      </button>
    </dialog>
  );
}
