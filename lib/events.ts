import { getSupabase } from "@/lib/supabase";
import { exampleTimes, findExample, isPreviewOn } from "@/lib/examples";

export type EventDetail = {
  title: string;
  description: string | null;
  location: string | null;
  start_time: string;
  end_time: string | null;
  is_free_food: boolean;
  id_needed: boolean;
  source: string;
  source_url: string | null;
  clubs: { name: string; instagram: string | null } | null;
  is_example?: boolean; // a made-up preview event, not in the database
};

export const SITE_URL = "https://whatsonadluni.com";

// One place to load a single event, used by the event page, its link preview and its calendar file
export async function getEvent(id: string): Promise<EventDetail | null> {
  if (id.startsWith("example-")) return getExample(id);
  if (!/^\d+$/.test(id)) return null; // ids are numbers
  const { data } = await getSupabase()
    .from("events")
    .select("title, description, location, start_time, end_time, is_free_food, id_needed, source, source_url, clubs(name, instagram)")
    .eq("id", id)
    .maybeSingle();
  return (data as unknown as EventDetail) ?? null;
}

// Events without an end time are treated as 2 hours long for calendars
export function endOrDefault(event: Pick<EventDetail, "start_time" | "end_time">) {
  return event.end_time ?? new Date(new Date(event.start_time).getTime() + 2 * 60 * 60 * 1000).toISOString();
}

// "20270224T013000Z": the format calendars expect (always UTC)
export function calendarStamp(iso: string) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function googleCalendarUrl(id: string, event: EventDetail) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.is_example ? `Example: ${event.title}` : event.title,
    dates: `${calendarStamp(event.start_time)}/${calendarStamp(endOrDefault(event))}`,
    details: [event.clubs?.name, event.is_free_food ? "Free food!" : null, `${SITE_URL}/events/${id}`]
      .filter(Boolean)
      .join("\n"),
    location: event.location ?? "",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// Example events only exist during the holiday preview; after O'Week their links 404
function getExample(id: string): EventDetail | null {
  const now = Date.now();
  const ex = findExample(id);
  if (!ex || !isPreviewOn(now)) return null;
  const { start, end } = exampleTimes(ex, now);
  return {
    title: ex.title,
    description: ex.description,
    location: ex.location,
    start_time: start,
    end_time: end,
    is_free_food: ex.freeFood,
    id_needed: ex.idNeeded,
    source: "example",
    source_url: null,
    clubs: { name: ex.club, instagram: null },
    is_example: true,
  };
}
