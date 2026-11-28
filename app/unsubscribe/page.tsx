import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "Unsubscribe · What's On Adl Uni", robots: { index: false } };

type SearchParams = Promise<{ token?: string }>;

async function Result({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  const valid = !!token && /^[0-9a-f-]{36}$/i.test(token);
  const { error } = valid ? await getSupabase().rpc("unsubscribe", { p_token: token }) : { error: true };

  return error ? (
    <>
      <h1 className="text-2xl font-bold">That link didn&apos;t work</h1>
      <p className="mt-2 text-muted">Try the unsubscribe link in your latest email again.</p>
    </>
  ) : (
    <>
      <h1 className="text-2xl font-bold">You&apos;re unsubscribed</h1>
      <p className="mt-2 text-muted">No more Monday emails. The site&apos;s still here whenever you&apos;re hungry.</p>
    </>
  );
}

export default function UnsubscribePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto w-full max-w-xl px-4 pt-[calc(3rem+env(safe-area-inset-top,0px))]">
      <Suspense fallback={<p className="text-muted">Unsubscribing…</p>}>
        <Result searchParams={searchParams} />
      </Suspense>
      <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-sage px-5 text-sm font-semibold text-white">
        See what&apos;s on
      </Link>
    </main>
  );
}
