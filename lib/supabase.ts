import { createClient } from "@supabase/supabase-js";

// Creates a Supabase client using the keys in .env.local
export function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}