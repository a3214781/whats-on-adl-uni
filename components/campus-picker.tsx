"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Campus = { label: string; slug: string };

// "Campus ▾" button in the filter bar that opens a checklist. Picking campuses updates the URL (?campus=city-east,magill).
export function CampusPicker({ campuses, selected, baseQuery }: { campuses: Campus[]; selected: string[]; baseQuery: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>(selected);
  // If the URL's campuses change from outside (e.g. "Clear filters"), match it without closing the menu
  const selectedKey = selected.join(",");
  const [lastKey, setLastKey] = useState(selectedKey);
  if (selectedKey !== lastKey) {
    setLastKey(selectedKey);
    setPicked(selected);
  }
  const [pending, startTransition] = useTransition();
  const box = useRef<HTMLDivElement>(null);


  // Close when tapping outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function apply(next: string[]) {
    setPicked(next);
    const params = new URLSearchParams(baseQuery);
    if (next.length) params.set("campus", next.join(","));
    else params.delete("campus");
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `/?${qs}` : "/", { scroll: false }));
  }

  const toggle = (slug: string) => apply(picked.includes(slug) ? picked.filter((s) => s !== slug) : [...picked, slug]);

  const label =
    picked.length === 0
      ? "Campus"
      : picked.length === 1
        ? campuses.find((c) => c.slug === picked[0])?.label ?? "Campus"
        : `${picked.length} campuses`;

  const on = picked.length > 0;

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-10 touch-manipulation items-center gap-1.5 rounded-full px-4 text-sm font-medium transition active:scale-95 ${
          on ? "bg-sage text-white" : "bg-white text-ink ring-1 ring-line hover:ring-sage/40"
        } ${pending ? "opacity-70" : ""}`}
      >
        {label}
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={`size-4 transition ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="m5.5 8 4.5 4.5L14.5 8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-20 w-60 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-line">
          <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">Campus</p>
          {campuses.map((c) => (
            <label key={c.slug} className="flex h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] hover:bg-sand/50">
              <input
                type="checkbox"
                checked={picked.includes(c.slug)}
                onChange={() => toggle(c.slug)}
                className="size-[18px] accent-[#2f6f62]"
              />
              {c.label}
            </label>
          ))}
          <div className="mt-1 flex gap-2 border-t border-line px-1 pt-2">
            <button type="button" onClick={() => apply([])} disabled={!on} className="h-10 flex-1 rounded-full text-sm font-medium text-muted disabled:opacity-40">
              Clear
            </button>
            <button type="button" onClick={() => setOpen(false)} className="h-10 flex-1 rounded-full bg-sage text-sm font-semibold text-white">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
