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

// For the square date tile on event cards, e.g. { month: "NOV", day: "28", weekday: "Sat" }
export function dateParts(start: string) {
  const d = new Date(start);
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-AU", { ...o, timeZone: TZ });
  return {
    month: part({ month: "short" }).toUpperCase(),
    day: part({ day: "numeric" }),
    weekday: part({ weekday: "short" }),
  };
}

// Just the times, e.g. "5:00 pm – 8:00 pm" (the date is shown in the tile)
export function formatTimeRange(start: string, end: string | null) {
  const s = new Date(start);
  if (!end) return time(s);
  const e = new Date(end);
  return day(s) === day(e) ? `${time(s)} – ${time(e)}` : `${time(s)} – ${day(e)}, ${time(e)}`;
}

// "2026-11-28": the calendar day in Adelaide, used to check if an event is today
export function adelaideDay(date: string | Date) {
  return new Date(date).toLocaleDateString("en-CA", { timeZone: TZ });
}
