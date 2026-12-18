import { ImageResponse } from "next/og";
import { requireTalent } from "@/features/studio/queries";
import {
  firstName,
  initials,
  normalizeImageMessage,
  normalizePostStyle,
  POST_STYLES,
  shorten,
} from "@/features/studio/social-post";

/** Small, tightly controlled fetch so a broken avatar never breaks post generation. */
async function loadAvatar(url: string | null): Promise<string | null> {
  if (!url) return null;
  const withResize = url.includes("storage/v1/object/public/avatars/")
    ? `${url}${url.includes("?") ? "&" : "?"}width=420&height=420&fit=crop`
    : url;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(withResize, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) return null;
    const type = (response.headers.get("content-type") ?? "").split(";")[0];
    if (!["image/jpeg", "image/png", "image/webp"].includes(type)) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 1_000_000) return null; // ImageResponse has a 500 KB asset budget.
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: Request) {
  const talent = await requireTalent("/studio/promote");
  const url = new URL(request.url);
  const theme = POST_STYLES[normalizePostStyle(url.searchParams.get("style"))];
  const customMessage = normalizeImageMessage(url.searchParams.get("message"));
  const avatar = await loadAvatar(talent.avatarUrl);

  const name = shorten(talent.displayName, 28);
  const first = firstName(name);
  const message = customMessage || "A personal video made just for you.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          position: "relative",
          overflow: "hidden",
          backgroundImage: theme.background,
          color: "#ffffff",
          padding: "72px 64px",
        }}
      >
        {/* Decorative light. */}
        <div style={{ position: "absolute", right: -160, top: -190, width: 720, height: 720, borderRadius: 360, background: theme.glow, opacity: 0.16, display: "flex" }} />
        <div style={{ position: "absolute", left: -210, bottom: -260, width: 640, height: 640, borderRadius: 320, background: theme.accent, opacity: 0.12, display: "flex" }} />

        {/* Brand. */}
        <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 800, letterSpacing: 3 }}>
          HEYLO
        </div>

        {/* Portrait. */}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 64 }}>
          <div style={{ display: "flex", position: "relative", width: 420, height: 420, borderRadius: 210, border: "10px solid rgba(255,255,255,0.94)", alignItems: "center", justifyContent: "center", overflow: "hidden", background: "rgba(255,255,255,0.14)" }}>
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" width={420} height={420} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <div style={{ display: "flex", fontSize: 150, fontWeight: 800, color: "#ffffff" }}>{initials(talent.displayName)}</div>
            )}
          </div>
        </div>

        {/* Name. */}
        <div style={{ display: "flex", marginTop: 44, fontSize: name.length > 22 ? 66 : 82, fontWeight: 800, lineHeight: 1.05, textAlign: "center" }}>
          {name}
        </div>

        {/* One-line message. */}
        <div style={{ display: "flex", marginTop: 26, fontSize: 30, lineHeight: 1.3, textAlign: "center", color: "rgba(255,255,255,0.86)" }}>
          &ldquo;{shorten(message, 70)}&rdquo;
        </div>

        {/* CTA. */}
        <div style={{ display: "flex", marginTop: "auto", padding: "24px 44px", borderRadius: 999, background: "#ffffff", color: "#0f172a", fontSize: 34, fontWeight: 800 }}>
          Book a moment from {first}
        </div>

        <div style={{ display: "flex", marginTop: 22, fontSize: 22, color: "rgba(255,255,255,0.76)" }}>
          heylo.pk/t/{talent.slug}
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="heylo-${talent.slug}-post.png"`,
      },
    },
  );
}
