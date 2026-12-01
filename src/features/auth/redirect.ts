/**
 * Only allow same-site relative paths after login, so `?next=//evil.com` can't
 * send users to another website (open redirect).
 */
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
