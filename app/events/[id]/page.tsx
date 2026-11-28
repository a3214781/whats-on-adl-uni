import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { formatEventTime } from "@/lib/format";

type Params = Promise<{ id: string }>;

type EventDetail = {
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
};

async function EventDetails({ params }: { params: Params }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound(); // ids are numbers, anything else is a 404

  const { data } = await getSupabase()
    .from("events")
    .select("title, description, location, start_time, end_time, is_free_food, id_needed, source, source_url, clubs(name, instagram)")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const event = data as unknown as EventDetail;

  return (
    <article>
      {event.clubs && (
        <p className="text-sm font-medium uppercase tracking-wide text-gray-500">{event.clubs.name}</p>
      )}
      <h1 className="mb-2 text-3xl font-bold">{event.title}</h1>

      <div className="mb-4 space-y-1 text-gray-700">
        <p>🕒 {formatEventTime(event.start_time, event.end_time)}</p>
        <p>📍 {event.location ?? "Location TBA"}</p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {event.is_free_food && (
          <span className="rounded-full bg-green-100 px-3 py-1 text-sm text-green-800">🍕 Free food</span>
        )}
        {event.id_needed && (
          <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm text-yellow-800">🪪 Bring student ID</span>
        )}
      </div>

      {event.description && <p className="mb-6 whitespace-pre-line">{event.description}</p>}

      {event.source === "ausa" && event.source_url && (
        <a href={event.source_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
          View on AUSA / get tickets →
        </a>
      )}
    </article>
  );
}

export default function EventPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <Link href="/" className="mb-6 inline-block text-sm text-gray-500 hover:text-black">
        ← All events
      </Link>
      <Suspense fallback={<p>Loading event...</p>}>
        <EventDetails params={params} />
      </Suspense>
    </main>
  );
}
