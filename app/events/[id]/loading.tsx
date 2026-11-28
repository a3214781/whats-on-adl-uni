// Shown instantly when you tap an event, while the event page loads
export default function Loading() {
  return (
    <div className="flex-1 bg-cream font-sans text-ink">
      <main className="mx-auto w-full max-w-xl px-4 pb-12 pt-[calc(0.75rem+env(safe-area-inset-top,0px))]">
        <div className="mb-4 h-11 w-28 animate-pulse rounded-full bg-sand" />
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
      </main>
    </div>
  );
}
