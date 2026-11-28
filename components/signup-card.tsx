"use client";

import { useActionState } from "react";
import { subscribe, type SignupState } from "@/app/actions";

// A quiet box at the bottom of the feed. No popups, no nagging.
export function SignupCard() {
  const [state, action, pending] = useActionState<SignupState, FormData>(subscribe, { status: "idle" });

  return (
    <section aria-labelledby="signup-title" className="mt-10 rounded-3xl bg-white p-5 ring-1 ring-line">
      <h2 id="signup-title" className="font-semibold">🍕 The free food list</h2>
      <p className="mt-1 text-sm text-muted">Every Monday, this week&apos;s free food events in your inbox. That&apos;s it.</p>

      {state.status === "done" ? (
        <p className="mt-4 rounded-2xl bg-sage-soft px-4 py-3 text-sm font-medium text-sage" role="status">
          You&apos;re on the list. See you Monday!
        </p>
      ) : (
        <form action={action} className="mt-4">
          <div className="flex gap-2">
            <label htmlFor="signup-email" className="sr-only">Email address</label>
            <input
              id="signup-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder="you@student.adelaide.edu.au"
              className="h-11 min-w-0 flex-1 rounded-full bg-cream px-4 text-[16px] ring-1 ring-line outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-sage"
            />
            {/* Spam trap, hidden from people */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <button
              type="submit"
              disabled={pending}
              className="h-11 shrink-0 touch-manipulation rounded-full bg-sage px-5 text-sm font-semibold text-white transition active:scale-95 disabled:opacity-60"
            >
              {pending ? "Adding…" : "Sign up"}
            </button>
          </div>
          {state.status === "error" && (
            <p className="mt-2 text-sm text-peach-ink" role="alert">{state.message}</p>
          )}
          <p className="mt-2 text-xs text-muted">No spam, unsubscribe anytime from any email.</p>
        </form>
      )}
    </section>
  );
}
