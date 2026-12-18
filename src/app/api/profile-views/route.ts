import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/** Records one view of a creator's public profile. Fire-and-forget from the profile page. */
export async function POST(request: Request) {
  if (!isSupabaseConfigured) return NextResponse.json({ ok: false }, { status: 204 });

  let slug = "";
  try {
    const body = (await request.json()) as { slug?: unknown };
    slug = typeof body.slug === "string" ? body.slug.trim().slice(0, 120) : "";
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!slug) return NextResponse.json({ ok: false }, { status: 400 });

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_profile_view", { p_slug: slug });
  if (error) {
    // Missing migration or transient failure: never break the page for analytics.
    console.error("record_profile_view failed", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
