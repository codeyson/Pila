import { KapilaFigure } from "@/kapila/figure";
import { CounterIcon } from "./icons";
import { LineMotion } from "./line-motion";

/**
 * The line as people would see it from the side: the counter, whoever is being
 * served, a "+4" for those who don't fit, and the last few in front of you.
 * Decorative: the Ticket says the same thing in words.
 */
export function LineView({
  serving,
  ahead,
  hidden = 0,
  more = 0,
  you,
  youLabel,
}: {
  serving: number | null;
  /** The Numbers right in front of you, in calling order. */
  ahead: number[];
  /** How many more are between the counter and `ahead`. */
  hidden?: number;
  /** How many more stand behind `ahead`, when there is no "you". */
  more?: number;
  you?: number;
  youLabel?: string;
}) {
  return (
    <LineMotion className="line-view">
      <div className="line-counter" data-busy={serving !== null}>
        <CounterIcon />
        {serving !== null && <LinePerson key={serving} number={serving} />}
      </div>
      <div className="line-people">
        {hidden > 0 && <span className="line-more">+{hidden}</span>}
        {ahead.map((n) => (
          <LinePerson key={n} number={n} />
        ))}
        {you !== undefined && <LinePerson key={you} number={you} you={youLabel} />}
        {more > 0 && <span className="line-more">+{more}</span>}
      </div>
    </LineMotion>
  );
}

function LinePerson({ number, you }: { number: number; you?: string }) {
  return (
    <span className="line-person" data-you={you ? true : undefined} data-move={number}>
      <KapilaFigure number={number} />
      <span className="line-number">{you ?? number}</span>
    </span>
  );
}
