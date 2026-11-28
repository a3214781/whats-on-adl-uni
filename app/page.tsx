import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { dateParts, formatTimeRange } from "@/lib/format";
import { PendingDim } from "@/components/pending-dim";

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

// Fixed-size square date tile, so it looks the same whatever the date is
function DateTile({ start }: { start: string }) {
  const { month, day } = dateParts(start);
  return (
    <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-sage-soft text-sage">
      <span className="text-[11px] font-semibold leading-none tracking-wider">{month}</span>
      <span className="mt-1 text-xl font-bold leading-none tabular-nums">{day}</span>
    </div>
  );
}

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
  if (error) {
    return <p className="rounded-2xl bg-peach p-4 text-sm text-peach-ink">Couldn&apos;t load events. Try refreshing.</p>;
  }

  const events = data as unknown as EventRow[];
  if (events.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line px-6 py-12 text-center">
        <p className="text-3xl" aria-hidden>{freeFoodOnly ? "🍕" : "🗓️"}</p>
        <p className="mt-3 font-semibold">{freeFoodOnly ? "No free food coming up" : "Nothing on right now"}</p>
        <p className="mt-1 text-sm text-muted">Check back soon. New events get added all the time.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {events.map((event) => (
        <li key={event.id}>
          <Link
            href={`/events/${event.id}`}
            className="relative flex touch-manipulation gap-4 rounded-3xl bg-white p-4 ring-1 ring-line transition hover:ring-sage/40 active:scale-[0.98] active:bg-sand/40"
          >
            <PendingDim />
            <DateTile start={event.start_time} />
            <div className="min-w-0 flex-1">
              {event.clubs && <p className="truncate text-xs font-medium text-muted">{event.clubs.name}</p>}
              <h2 className="mt-0.5 text-[17px] font-semibold leading-snug">{event.title}</h2>
              <p className="mt-1 text-sm text-muted">{formatTimeRange(event.start_time, event.end_time)}</p>
              {event.location && <p className="truncate text-sm text-muted">{event.location}</p>}
              {event.is_free_food && (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-peach px-2.5 py-1 text-xs font-semibold text-peach-ink">
                  🍕 Free food
                </span>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// The filter buttons are plain links: "/" shows everything, "/?food=1" shows free food only
async function Filters({ searchParams }: { searchParams: SearchParams }) {
  const { food } = await searchParams;
  const chip = "relative inline-flex h-10 touch-manipulation items-center rounded-full px-4 text-sm font-medium transition active:scale-95";
  const active = `${chip} bg-sage text-white`;
  const inactive = `${chip} bg-white text-ink ring-1 ring-line hover:ring-sage/40`;
  return (
    <nav className="mb-5 flex gap-2" aria-label="Filter events">
      <Link href="/" className={food === "1" ? inactive : active}>All events<PendingDim rounded="rounded-full" /></Link>
      <Link href="/?food=1" className={food === "1" ? active : inactive}>🍕 Free food<PendingDim rounded="rounded-full" /></Link>
    </nav>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading events">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-4 rounded-3xl bg-white p-4 ring-1 ring-line">
          <div className="size-14 animate-pulse rounded-2xl bg-sand" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3 w-24 animate-pulse rounded bg-sand" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-sand" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-sand" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] pt-[calc(1.5rem+env(safe-area-inset-top,0px))]">
      <header className="mb-5">
        <p className="text-sm font-medium text-sage">Adelaide Uni</p>
        <h1 className="mt-1 text-[32px] font-bold leading-tight tracking-tight">What&apos;s on</h1>
        <p className="mt-1 text-[15px] text-muted">Every club event in one place, no more following 30 Instagram pages.</p>
      </header>
      <Suspense fallback={<div className="mb-5 h-10" />}>
        <Filters searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<ListSkeleton />}>
        <EventsList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
