/** The calendar day (YYYY-MM-DD) at `at` in the given IANA time zone. Safe to use in the browser. */
export function dayIn(timezone: string, at: Date): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}
