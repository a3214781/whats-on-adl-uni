"use client";

import { useLinkStatus } from "next/link";

// Put inside a <Link> (which needs `relative`). While the next page is loading,
// it gently darkens the thing you tapped, so you know your tap worked.
export function PendingDim({ rounded = "rounded-3xl" }: { rounded?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 ${rounded} bg-ink transition-opacity duration-150 ${
        pending ? "opacity-[0.08]" : "opacity-0"
      }`}
    />
  );
}
