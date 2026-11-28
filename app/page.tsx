import { Suspense } from "react";
import { connection } from "next/server";
import { getSupabase } from "@/lib/supabase";

type Event = {
  id: number;
  title: string;
  description: string | null;
  location: string;
  start_time: string;
  is_free_food: boolean;
};

async function EventsList() {
  await connection(); // fetch fresh events on every visit

  const { data: events, error } = await getSupabase()
    .from("events")
    .select("id, title, description, location, start_time, is_free_food")
    .order("start_time", { ascending: true });

  if (error) return <p className="text-red-500">Error: {error.message}</p>;
  if (!events || events.length === 0) return <p>No events yet.</p>;

  return (
    <ul className="space-y-4">
      {(events as Event[]).map((event) => (
        <li key={event.id} className="rounded-xl border p-4">
          <h2 className="text-lg font-semibold">{event.title}</h2>
          <p className="text-sm text-gray-500">
            {new Date(event.start_time).toLocaleString("en-AU", {
              timeZone: "Australia/Adelaide",
            })}{" "}
            · {event.location}
          </p>
          {event.description && <p className="mt-2">{event.description}</p>}
          {event.is_free_food && (
            <span className="mt-2 inline-block rounded-full bg-green-100 px-3 py-1 text-sm text-green-800">
              🍕 Free food
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-6 text-3xl font-bold">Uni Events</h1>
      <Suspense fallback={<p>Loading events...</p>}>
        <EventsList />
      </Suspense>
    </main>
  );
}