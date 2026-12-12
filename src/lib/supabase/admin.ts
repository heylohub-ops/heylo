import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./config";

/**
 * Service-role client. Bypasses RLS, so only use it in trusted server code that has already
 * verified the caller: payment webhooks and the top-up return page. Never in a Server Action
 * that takes user input straight through.
 */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !secret) {
    throw new Error("SUPABASE_SECRET_KEY is not set: payment confirmation needs the service-role key.");
  }
  return createSupabaseClient(supabaseUrl, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
