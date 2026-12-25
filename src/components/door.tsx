import type { ReactNode } from "react";
import { KapilaFigure, PilotFigure } from "@/kapila/figure";

/**
 * A page with one form (sign up, sign in, the Staff PIN). One column on a phone;
 * on a computer the words and a few Ka-pila stand beside the form.
 */
export function Door({ words, children }: { words: ReactNode; children: ReactNode }) {
  return (
    <div className="door">
      <div className="door-words">
        {words}
        <div className="door-cast" aria-hidden="true">
          <PilotFigure />
          {[2, 5, 1].map((n) => (
            <KapilaFigure key={n} number={n} />
          ))}
        </div>
      </div>
      <div className="door-form">{children}</div>
    </div>
  );
}
