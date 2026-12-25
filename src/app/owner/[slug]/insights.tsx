import { Scene } from "@/components/scene";
import { durationText } from "@/queue/estimate";
import type { Insights } from "@/queue/queue";

function hourName(hour: number) {
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve} ${hour < 12 ? "AM" : "PM"}`;
}

function dayName(day: string, long = false) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-PH", { weekday: long ? "long" : "short", timeZone: "UTC" });
}

function duration(minutes: number) {
  return minutes < 90 ? `${minutes} minutes` : `${Math.round(minutes / 60)} hours`;
}

/** The last 7 days in one look: how many, when they come, how long they wait, and what they thought. */
export function InsightsPanel({ insights }: { insights: Insights }) {
  const { days, hours, served, lost, averageWaitMinutes, minutesFreed, ratings } = insights;
  if (served === 0) {
    return (
      <section className="panel" aria-labelledby="insights-title">
        <h2 id="insights-title" className="panel-title">Your week</h2>
        <p className="note">
          After your first served customer, this shows your busiest hour, how long people wait, and what they thought.
        </p>
      </section>
    );
  }
  const topDay = Math.max(...days.map((d) => d.served), 1);
  const topHour = Math.max(...hours);
  const busiest = hours.indexOf(topHour);
  // Only the hours the shop is really used, so the bars are wide enough to read.
  const from = hours.findIndex((n) => n > 0);
  const to = hours.length - 1 - [...hours].reverse().findIndex((n) => n > 0);
  const open = hours.slice(from, to + 1).map((joined, i) => ({ hour: from + i, joined }));
  const rated = ratings.great + ratings.okay + ratings.bad;

  return (
    <section className="panel insights" aria-labelledby="insights-title">
      <h2 id="insights-title" className="panel-title">Your week</h2>
      {minutesFreed > 0 && (
        <p className="insights-lead">
          Your customers got back <strong>{duration(minutesFreed)}</strong> they would have spent standing in line.
        </p>
      )}
      <dl className="insight-facts">
        <div>
          <dt>Served</dt>
          <dd>{served}</dd>
        </div>
        <div>
          <dt>Usual wait</dt>
          <dd>{averageWaitMinutes === null ? "–" : durationText(averageWaitMinutes)}</dd>
        </div>
        <div>
          <dt>Left or missed</dt>
          <dd>{lost}</dd>
        </div>
        <div>
          <dt>Said it was great</dt>
          <dd>{rated === 0 ? "–" : `${Math.round((ratings.great / rated) * 100)}%`}</dd>
        </div>
      </dl>

      <figure className="bars">
        <figcaption>Customers served each day</figcaption>
        <Scene as="ol">
          {days.map(({ day, served: count }, i) => (
            <li key={day} data-strong={i === days.length - 1}>
              <span className="bar-value">{count}</span>
              <span className="bar" style={{ height: `${(count / topDay) * 100}%` }} />
              <span className="bar-label">
                <span aria-hidden="true">{i === days.length - 1 ? "Today" : dayName(day)}</span>
                <span className="sr-only">{i === days.length - 1 ? "today" : dayName(day, true)}</span>
              </span>
            </li>
          ))}
        </Scene>
      </figure>

      <figure className="bars bars-hours">
        <figcaption>
          People come most around <strong>{hourName(busiest)}</strong>
        </figcaption>
        <Scene as="ol">
          {open.map(({ hour, joined }) => (
            <li key={hour} data-strong={hour === busiest} title={`${hourName(hour)}: ${joined} joined this week`}>
              <span className="bar" style={{ height: `${(joined / topHour) * 100}%` }} />
              <span className="bar-label" data-quiet={(hour - from) % 3 !== 0}>
                {hourName(hour)}
              </span>
              <span className="sr-only">{joined} joined</span>
            </li>
          ))}
        </Scene>
      </figure>
    </section>
  );
}
