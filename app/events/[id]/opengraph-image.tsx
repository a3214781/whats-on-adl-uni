import { ImageResponse } from "next/og";
import { getEvent } from "@/lib/events";
import { dateParts, formatTimeRange } from "@/lib/format";

// The preview card shown when someone shares an event link in a group chat
export const alt = "Event on What's On Adl Uni";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await getEvent(id);
  const title = event?.title ?? "Event not found";
  const { month, day, weekday } = event ? dateParts(event.start_time) : { month: "", day: "", weekday: "" };

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "70px 80px", background: "#fbf7f0", color: "#2b2622" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          {event && (
            <div style={{ width: 170, height: 170, borderRadius: 36, background: "#e3efe9", color: "#2f6f62", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: 3 }}>{month}</div>
              <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1 }}>{day}</div>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            {event?.clubs && <div style={{ fontSize: 32, color: "#2f6f62", fontWeight: 700 }}>{event.clubs.name}</div>}
            <div style={{ fontSize: title.length > 40 ? 60 : 76, fontWeight: 800, lineHeight: 1.05, marginTop: 8 }}>{title}</div>
            {event && (
              <div style={{ fontSize: 32, color: "#6e645a", marginTop: 16 }}>
                {`${weekday} · ${formatTimeRange(event.start_time, event.end_time)}${event.location ? ` · ${event.location}` : ""}`}
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {event?.is_free_food ? (
            <div style={{ background: "#f9cfa8", color: "#9a4a1c", fontSize: 36, fontWeight: 800, padding: "14px 30px", borderRadius: 999 }}>FREE FOOD</div>
          ) : (
            <div style={{ display: "flex" }} />
          )}
          <div style={{ fontSize: 34, fontWeight: 700, color: "#2f6f62" }}>whatsonadluni.com</div>
        </div>
      </div>
    ),
    size,
  );
}
