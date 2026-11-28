import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { adelaideDay, dateParts, formatTimeRange } from "@/lib/format";
import { PendingDim } from "@/components/pending-dim";
import { SignupCard } from "@/components/signup-card";
import { CampusPicker } from "@/components/campus-picker";
import { EXAMPLES, MIN_REAL_EVENTS, PREVIEW_ENDS, exampleTimes } from "@/lib/examples";

type EventRow = {
  id: number;
  title: string;
  location: string | null;
  start_time: string;
  end_time: string | null;
  is_free_food: boolean;
  is_ticketed: boolean;
  campus: string | null;
  clubs: { name: string } | null; // joined from the clubs table via club_id
};

// Filters live in the URL, e.g. /?when=today&food=1&campus=city-east, so a filtered view can be shared
type Filters = { when?: string; food?: string; noticket?: string; campus?: string };
type SearchParams = Promise<Filters>;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const DAY = 24 * 60 * 60 * 1000;

// Safe here: this page renders fresh on every visit (see connection() below), so "now" is the visitor's now
const currentTime = () => Date.now();

// Build a link that changes some filters and keeps the rest
function hrefWith(current: Filters, changes: Filters) {
  const merged = { ...current, ...changes };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) if (value) params.set(key, value);
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

const chipBase =
  "relative inline-flex h-10 shrink-0 touch-manipulation items-center rounded-full px-4 text-sm font-medium transition active:scale-95";
const chipOn = `${chipBase} bg-sage text-white`;
const chipOff = `${chipBase} bg-white text-ink ring-1 ring-line hover:ring-sage/40`;

function Chip({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={on ? chipOn : chipOff} aria-current={on ? "true" : undefined} scroll={false}>
      {children}
      <PendingDim rounded="rounded-full" />
    </Link>
  );
}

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
  const f = await searchParams;

  await connection(); // fetch fresh data on every visit
  const now = currentTime();
  const nowIso = new Date(now).toISOString();

  const { data, error } = await getSupabase()
    .from("events")
    .select("id, title, location, start_time, end_time, is_free_food, is_ticketed, campus, clubs(name)")
    // only events that haven't finished yet
    .or(`end_time.gte."${nowIso}",and(end_time.is.null,start_time.gte."${nowIso}")`)
    .order("start_time", { ascending: true });

  if (error) {
    return <p className="rounded-2xl bg-peach p-4 text-sm text-peach-ink">Couldn&apos;t load events. Try refreshing.</p>;
  }

  const upcoming = data as unknown as EventRow[];
  const endOf = (e: EventRow) => (e.end_time ? Date.parse(e.end_time) : Date.parse(e.start_time) + 2 * 60 * 60 * 1000);
  const isOnNow = (e: EventRow) => Date.parse(e.start_time) <= now && endOf(e) >= now;
  const today = adelaideDay(new Date(now));

  // The campus list only shows campuses that actually have upcoming events
  const campuses = [...new Set(upcoming.map((e) => e.campus).filter((c): c is string => !!c))]
    .sort()
    .map((label) => ({ label, slug: slug(label) }));
  const pickedCampuses = (f.campus ?? "").split(",").filter(Boolean);
  const baseQuery = new URLSearchParams(
    Object.entries(f).filter((kv): kv is [string, string] => kv[0] !== "campus" && !!kv[1]),
  ).toString();

  const events = upcoming.filter((e) => {
    if (f.when === "today" && !(adelaideDay(e.start_time) === today || isOnNow(e))) return false;
    if (f.when === "week" && Date.parse(e.start_time) > now + 7 * DAY) return false;
    if (f.food && !e.is_free_food) return false;
    if (f.noticket && e.is_ticketed) return false;
    if (pickedCampuses.length && (!e.campus || !pickedCampuses.includes(slug(e.campus)))) return false;
    return true;
  });

  const anyFilter = !!(f.when || f.food || f.noticket || f.campus);
  // Holiday preview: example cards while there are few real events, switched off automatically at O'Week
  const showPreview = upcoming.length < MIN_REAL_EVENTS && now < PREVIEW_ENDS && !anyFilter;

  return (
    <>
      <div className="mb-5 flex items-start gap-2">
        {/* The chips scroll sideways on small phones; the campus button stays pinned on the right */}
        <nav aria-label="Filter events" className="-ml-4 flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 pl-4 pr-6 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_85%,transparent)]">
          <Chip href={hrefWith(f, { when: undefined })} on={!f.when}>All</Chip>
          <Chip href={hrefWith(f, { when: "today" })} on={f.when === "today"}>Today</Chip>
          <Chip href={hrefWith(f, { when: "week" })} on={f.when === "week"}>This week</Chip>
          <Chip href={hrefWith(f, { food: f.food ? undefined : "1" })} on={!!f.food}>🍕 Free food</Chip>
          <Chip href={hrefWith(f, { noticket: f.noticket ? undefined : "1" })} on={!!f.noticket}>No ticket</Chip>
        </nav>
        {campuses.length > 1 && (
          <CampusPicker campuses={campuses} selected={pickedCampuses} baseQuery={baseQuery} />
        )}
      </div>

      {showPreview && (
        <div className="mb-4 rounded-3xl bg-sage-soft px-5 py-4 text-sage">
          <p className="font-semibold">Launching for O&apos;Week 2027 🎉</p>
          <p className="mt-0.5 text-sm text-sage/80">
            Club events are quiet over the holidays. Tap an example below to see how it works.
          </p>
        </div>
      )}

      {events.length === 0 && showPreview ? null : events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-6 py-12 text-center">
          <p className="text-3xl" aria-hidden>{f.food ? "🍕" : "🗓️"}</p>
          <p className="mt-3 font-semibold">{anyFilter ? "Nothing matches those filters" : "Nothing on right now"}</p>
          <p className="mt-1 text-sm text-muted">
            {anyFilter ? (
              <Link href="/" className="font-medium text-sage underline underline-offset-2">Clear filters</Link>
            ) : (
              "Check back soon. New events get added all the time."
            )}
          </p>
        </div>
      ) : (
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
                  {(isOnNow(event) || event.is_free_food || event.campus) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {isOnNow(event) && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-2.5 py-1 text-xs font-semibold text-white">
                          <span className="size-1.5 rounded-full bg-white" aria-hidden /> On now
                        </span>
                      )}
                      {event.is_free_food && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2.5 py-1 text-xs font-semibold text-peach-ink">
                          🍕 Free food
                        </span>
                      )}
                      {event.campus && (
                        <span className="inline-flex items-center rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-muted">
                          {event.campus}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {showPreview && (
        <ul className={`space-y-3 ${events.length ? "mt-3" : ""}`} aria-label="Example events">
          {EXAMPLES.map((ex) => {
            const { start, end } = exampleTimes(ex, now);
            return (
              <li key={ex.key}>
                <Link
                  href={`/events/${ex.key}`}
                  className="relative flex touch-manipulation gap-4 rounded-3xl border-2 border-dashed border-line bg-white/60 p-4 transition hover:border-sage/40 active:scale-[0.98] active:bg-sand/40"
                >
                <PendingDim />
                <DateTile start={start} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-muted">{ex.club}</p>
                  <h2 className="mt-0.5 text-[17px] font-semibold leading-snug">{ex.title}</h2>
                  <p className="mt-1 text-sm text-muted">{formatTimeRange(start, end)}</p>
                  <p className="truncate text-sm text-muted">{ex.location}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-cream">Example</span>
                    {ex.freeFood && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2.5 py-1 text-xs font-semibold text-peach-ink">🍕 Free food</span>
                    )}
                    <span className="inline-flex items-center rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-muted">{ex.campus}</span>
                  </div>
                </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading events">
      <div className="mb-5 flex gap-2">
        {[56, 70, 96, 112].map((w) => (
          <div key={w} className="h-10 animate-pulse rounded-full bg-sand" style={{ width: w }} />
        ))}
      </div>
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
      <Suspense fallback={<ListSkeleton />}>
        <EventsList searchParams={searchParams} />
      </Suspense>
      <SignupCard />
    </main>
  );
}
