import { getEvent, endOrDefault, calendarStamp, SITE_URL } from "@/lib/events";

// Escape text for the .ics format
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// GET /events/123/calendar → a .ics file that opens "Add to Calendar" on iPhone, Mac and Outlook
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) return new Response("Event not found", { status: 404 });

  const description = [event.clubs?.name, event.is_free_food ? "Free food!" : null, `${SITE_URL}/events/${id}`]
    .filter(Boolean)
    .join("\n");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//What's On Adl Uni//EN",
    "BEGIN:VEVENT",
    `UID:event-${id}@whatsonadluni.com`,
    `DTSTAMP:${calendarStamp(new Date().toISOString())}`,
    `DTSTART:${calendarStamp(event.start_time)}`,
    `DTEND:${calendarStamp(endOrDefault(event))}`,
    `SUMMARY:${esc(event.is_example ? `Example: ${event.title}` : event.title)}`,
    `DESCRIPTION:${esc(description)}`,
    event.location ? `LOCATION:${esc(event.location)}` : null,
    `URL:${SITE_URL}/events/${id}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="event-${id}.ics"`,
    },
  });
}
