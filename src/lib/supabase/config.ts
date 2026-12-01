// Public values: the publishable key is safe in the browser, and RLS protects the data.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** False until .env.local is filled in. Lets the landing page run before Supabase is set up. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
