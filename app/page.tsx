import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { formatEventTime } from "@/lib/format";

type EventRow = {
  id: number;
  title: string;
  location: string | null;
  start_time: string;
  end_time: string | null;
  is_free_food: boolean;
  clubs: { name: string } | null; // joined from the clubs table via club_id
};

type SearchParams = Promise<{ food?: string }>;

async function EventsList({ searchParams }: { searchParams: SearchParams }) {
  const { food } = await searchParams;
  const freeFoodOnly = food === "1";

  await connection(); // fetch fresh data on every visit
  const now = new Date().toISOString();

  let query = getSupabase()
    .from("events")
    .select("id, title, location, start_time, end_time, is_free_food, clubs(name)")
    // only events that haven't finished yet
    .or(`end_time.gte."${now}",and(end_time.is.null,start_time.gte."${now}")`)
    .order("start_time", { ascending: true });

  if (freeFoodOnly) query = query.eq("is_free_food", true);

  const { data, error } = await query;
  if (error) return <p className="text-red-500">Error: {error.message}</p>;

  const events = data as unknown as EventRow[];
  if (events.length === 0) {
    return <p className="text-gray-500">{freeFoodOnly ? "No free food events coming up." : "No upcoming events."}</p>;
  }

  return (
    <ul className="space-y-4">
      {events.map((event) => (
        <li key={event.id}>
          <Link
            href={`/events/${event.id}`}
            className="block rounded-xl border p-4 transition hover:border-gray-400 hover:shadow-sm"
          >
            {event.clubs && (
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{event.clubs.name}</p>
            )}
            <h2 className="text-lg font-semibold">{event.title}</h2>
            <p className="text-sm text-gray-600">
              {formatEventTime(event.start_time, event.end_time)}
              {event.location && ` · ${event.location}`}
            </p>
            {event.is_free_food && (
              <span className="mt-2 inline-block rounded-full bg-green-100 px-3 py-1 text-sm text-green-800">
                🍕 Free food
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

// The filter buttons are plain links: "/" shows everything, "/?food=1" shows free food only
async function Filters({ searchParams }: { searchParams: SearchParams }) {
  const { food } = await searchParams;
  const active = "rounded-full bg-black px-4 py-1.5 text-sm text-white";
  const inactive = "rounded-full border px-4 py-1.5 text-sm hover:bg-gray-100";
  return (
    <div className="mb-6 flex gap-2">
      <Link href="/" className={food === "1" ? inactive : active}>All events</Link>
      <Link href="/?food=1" className={food === "1" ? active : inactive}>🍕 Free food</Link>
    </div>
  );
}

export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-3xl font-bold">Uni Events</h1>
      <Suspense fallback={<div className="mb-6 h-9" />}>
        <Filters searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p>Loading events...</p>}>
        <EventsList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
