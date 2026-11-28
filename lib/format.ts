const TZ = "Australia/Adelaide";

const day = (d: Date) =>
  d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
const time = (d: Date) =>
  d.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit", timeZone: TZ });

// e.g. "Sat 28 Nov, 5:00 pm – 8:00 pm" (always in Adelaide time)
export function formatEventTime(start: string, end: string | null) {
  const s = new Date(start);
  if (!end) return `${day(s)}, ${time(s)}`;
  const e = new Date(end);
  const sameDay = day(s) === day(e);
  return sameDay
    ? `${day(s)}, ${time(s)} – ${time(e)}`
    : `${day(s)}, ${time(s)} – ${day(e)}, ${time(e)}`;
}
