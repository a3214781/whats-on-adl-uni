"use client";

import { useState } from "react";

// Opens the phone's share sheet (Messages, Instagram, Messenger...). On computers it copies the link instead.
export function ShareButton({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // user closed the share sheet: nothing to do
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex h-11 flex-1 touch-manipulation items-center justify-center gap-2 rounded-full bg-white text-[15px] font-semibold text-ink ring-1 ring-line transition hover:ring-sage/40 active:scale-[0.98] active:bg-sand/40"
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-[18px]" aria-hidden>
        <path d="M10 12.5V3M6.5 6.5 10 3l3.5 3.5M5 10H4.25A1.25 1.25 0 0 0 3 11.25v4.5A1.25 1.25 0 0 0 4.25 17h11.5A1.25 1.25 0 0 0 17 15.75v-4.5A1.25 1.25 0 0 0 15.75 10H15" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {copied ? "Link copied" : "Share"}
    </button>
  );
}
