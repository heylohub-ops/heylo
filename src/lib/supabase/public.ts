import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./config";

/**
 * Cookie-less client for public reference data (categories, approved talents).
 * It doesn't depend on the request, so it can be used inside `'use cache'` functions.
 */
export function createPublicClient() {
  return createSupabaseClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
