"use server";

import { getSupabase } from "@/lib/supabase";

export type SignupState = { status: "idle" | "done" | "error"; message?: string };

// Called by the signup form. The database function checks the email and ignores duplicates.
export async function subscribe(_prev: SignupState, formData: FormData): Promise<SignupState> {
  // Hidden "website" field: real people never fill it in, spam bots usually do
  if (formData.get("website")) return { status: "done" };

  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) {
    return { status: "error", message: "That email doesn't look quite right." };
  }

  const { error } = await getSupabase().rpc("subscribe", { p_email: email });
  if (error) return { status: "error", message: "Something went wrong. Try again in a sec." };
  return { status: "done" };
}
