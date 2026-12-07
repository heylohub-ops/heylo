import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PREVIEW_COOKIE } from "@/features/studio/preview";

function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/studio";
  return value;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));
  const cookieStore = await cookies();
  cookieStore.set(PREVIEW_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
  });
  redirect(next);
}
