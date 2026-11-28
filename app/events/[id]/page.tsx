import { Suspense, type ReactNode } from "react";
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

const iconClass = "size-5 shrink-0";

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={iconClass} aria-hidden>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M10 6v4l2.5 1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={iconClass} aria-hidden>
      <path d="M10 17.5s5.5-4.6 5.5-9.25a5.5 5.5 0 1 0-11 0C4.5 12.9 10 17.5 10 17.5Z" strokeLinejoin="round" />
      <circle cx="10" cy="8.25" r="2" />
    </svg>
  );
}

function CardIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={iconClass} aria-hidden>
      <rect x="2.75" y="4.75" width="14.5" height="10.5" rx="2" />
      <circle cx="7.25" cy="9.25" r="1.5" />
      <path d="M5 13c.5-1 1.3-1.5 2.25-1.5S9 12 9.5 13M11.5 8.5h3.5M11.5 11h2.5" strokeLinecap="round" />
    </svg>
  );
}

function DetailRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 px-4 py-3.5">
      <span className="mt-0.5 text-sage">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
        <p className="mt-0.5 text-[15px] text-ink">{children}</p>
      </div>
    </div>
  );
}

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
  const hasTicketLink = event.source === "ausa" && event.source_url;

  return (
    <article className={hasTicketLink ? "pb-36" : undefined}>
      {event.clubs && <p className="text-sm font-semibold text-sage">{event.clubs.name}</p>}
      <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight text-ink">{event.title}</h1>

      {event.is_free_food && (
        <div className="mt-5 flex items-center gap-3 rounded-3xl bg-peach p-4 text-peach-ink">
          <span className="text-3xl leading-none" aria-hidden>🍕</span>
          <div>
            <p className="text-lg font-bold leading-tight">Free food</p>
            <p className="text-sm text-peach-ink/80">Food is on at this event. Get there early, it goes fast.</p>
          </div>
        </div>
      )}

      <div className="mt-5 divide-y divide-line rounded-3xl bg-white ring-1 ring-line">
        <DetailRow icon={<ClockIcon />} label="When">
          {formatEventTime(event.start_time, event.end_time)}
        </DetailRow>
        <DetailRow icon={<PinIcon />} label="Where">
          {event.location ?? <span className="text-muted">Location TBA</span>}
        </DetailRow>
        {event.id_needed && (
          <DetailRow icon={<CardIcon />} label="Bring">
            Your student ID card
          </DetailRow>
        )}
      </div>

      {event.description && (
        <section className="mt-7">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">About this event</h2>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink">{event.description}</p>
        </section>
      )}

      {hasTicketLink && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-cream/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur">
          <a
            href={event.source_url!}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto flex h-12 max-w-xl items-center justify-center gap-2 rounded-full bg-sage text-[15px] font-semibold text-white transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
          >
            View on AUSA
            <span aria-hidden>↗</span>
          </a>
          <p className="mx-auto mt-2 max-w-xl text-center text-xs text-muted">
            Tickets are sold on the AUSA site. You&apos;ll need to log in there to buy them.
          </p>
        </div>
      )}
    </article>
  );
}

function DetailSkeleton() {
  return (
    <div aria-label="Loading event">
      <div className="h-4 w-32 animate-pulse rounded bg-sand" />
      <div className="mt-3 h-8 w-4/5 animate-pulse rounded bg-sand" />
      <div className="mt-6 h-32 animate-pulse rounded-3xl bg-white ring-1 ring-line" />
      <div className="mt-7 space-y-2">
        <div className="h-3 w-full animate-pulse rounded bg-sand" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-sand" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-sand" />
      </div>
    </div>
  );
}

export default function EventPage({ params }: { params: Params }) {
  return (
    <div className="flex-1 bg-cream font-sans text-ink">
      <main className="mx-auto w-full max-w-xl px-4 pb-12 pt-[calc(0.75rem+env(safe-area-inset-top,0px))]">
        <Link
          href="/"
          className="-ml-2 mb-4 inline-flex h-11 touch-manipulation items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted transition hover:text-ink active:bg-sand"
        >
          <span aria-hidden>←</span> All events
        </Link>
        <Suspense fallback={<DetailSkeleton />}>
          <EventDetails params={params} />
        </Suspense>
      </main>
    </div>
  );
}
