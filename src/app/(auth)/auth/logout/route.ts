import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { PREVIEW_COOKIE } from "@/features/studio/preview";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

async function clearSession() {
  if (isSupabaseConfigured) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Proceed to clear cookies directly even if Supabase client fails.
    }
  }

  const cookieStore = await cookies();
  const names = cookieStore
    .getAll()
    .map((c) => c.name)
    .filter((name) => name.startsWith("sb-") || name === PREVIEW_COOKIE);

  for (const name of names) {
    cookieStore.delete(name);
  }

  revalidatePath("/", "layout");
  return names;
}

export async function POST() {
  const cleared = await clearSession();
  const response = NextResponse.json({ ok: true });
  for (const name of cleared) {
    response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return response;
}

export async function GET(request: NextRequest) {
  const cleared = await clearSession();
  const response = NextResponse.redirect(new URL("/", request.url));
  for (const name of cleared) {
    response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return response;
}
