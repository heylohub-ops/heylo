import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/features/auth/redirect";
import { updateSession } from "@/lib/supabase/proxy";

// Cheap first gate only. Pages re-check on the server, and RLS is the final gate.
const SIGNED_IN_ONLY = ["/orders", "/settings", "/studio", "/admin", "/join/apply"];
const SIGNED_OUT_ONLY = ["/login", "/signup"];

const matches = (path: string, prefixes: string[]) =>
  prefixes.some((p) => path === p || path.startsWith(`${p}/`));

export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname, search, searchParams } = request.nextUrl;

  let target: string | null = null;
  if (!userId && matches(pathname, SIGNED_IN_ONLY)) {
    target = `/login?next=${encodeURIComponent(pathname + search)}`;
  } else if (userId && pathname === "/join") {
    target = "/join/apply"; // signed-in users go straight to the creator application
  } else if (userId && matches(pathname, SIGNED_OUT_ONLY)) {
    target = safeNext(searchParams.get("next"));
  }

  if (!target) return response;

  // Keep any refreshed session cookies on the redirect.
  const redirect = NextResponse.redirect(new URL(target, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: [
    // Everything except static files and images.
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};
