"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./config";

/** Supabase client for the browser, used for direct-to-storage video uploads. RLS applies. */
export function createBrowserSupabase() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
