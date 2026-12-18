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
  const headline = talent.headline ? shorten(talent.headline, 76) : null;
  const message = customMessage || "A message made just for them — something they'll keep forever.";
  const showRating = talent.ratingCount >= 5;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          overflow: "hidden",
          backgroundImage: theme.background,
          color: "#ffffff",
          padding: "62px 64px",
        }}
      >
        {/* Decorative light and shapes. */}
        <div style={{ position: "absolute", right: -160, top: -190, width: 720, height: 720, borderRadius: 360, background: theme.glow, opacity: 0.16, display: "flex" }} />
        <div style={{ position: "absolute", left: -210, bottom: -260, width: 640, height: 640, borderRadius: 320, background: theme.accent, opacity: 0.12, display: "flex" }} />
        <div style={{ position: "absolute", right: 110, bottom: 210, width: 18, height: 18, borderRadius: 9, background: theme.accent, opacity: 0.7, display: "flex" }} />
        <div style={{ position: "absolute", left: 96, top: 370, width: 12, height: 12, borderRadius: 6, background: "#ffffff", opacity: 0.5, display: "flex" }} />

        {/* Brand row. */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, borderRadius: 16, background: "#ffffff", color: "#1d4ed8", fontSize: 34, fontWeight: 800 }}>H</div>
            <div style={{ display: "flex", marginLeft: 18, fontSize: 38, fontWeight: 800, letterSpacing: 2 }}>HEYLO</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", border: "1px solid rgba(255,255,255,0.35)", borderRadius: 999, padding: "10px 22px", fontSize: 19, fontWeight: 600, letterSpacing: 2, color: theme.highlight }}>
            PERSONAL VIDEO MESSAGES
          </div>
        </div>

        {/* Portrait. */}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 54 }}>
          <div style={{ display: "flex", position: "relative", width: 430, height: 430, borderRadius: 215, border: "10px solid rgba(255,255,255,0.94)", alignItems: "center", justifyContent: "center", overflow: "hidden", background: "rgba(255,255,255,0.14)" }}>
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" width={430} height={430} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <div style={{ display: "flex", fontSize: 150, fontWeight: 800, color: "#ffffff" }}>{initials(talent.displayName)}</div>
            )}
          </div>
        </div>

        {/* Name and hook. */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 44 }}>
          <div style={{ display: "flex", fontSize: 24, fontWeight: 600, letterSpacing: 4, color: theme.highlight, textTransform: "uppercase" }}>A personal video from</div>
          <div style={{ display: "flex", marginTop: 12, fontSize: name.length > 22 ? 66 : 82, fontWeight: 800, lineHeight: 1.05, textAlign: "center" }}>{name}</div>
          {headline ? (
            <div style={{ display: "flex", marginTop: 16, fontSize: 28, color: "rgba(255,255,255,0.82)", textAlign: "center", lineHeight: 1.25 }}>{headline}</div>
          ) : null}
        </div>

        {/* Message card. */}
        <div style={{ display: "flex", marginTop: 34, padding: "28px 38px", borderRadius: 28, background: "rgba(3,7,18,0.42)", border: "1px solid rgba(255,255,255,0.22)" }}>
          <div style={{ display: "flex", fontSize: 32, lineHeight: 1.3, textAlign: "center", color: "#ffffff" }}>
            &ldquo;{shorten(message, 110)}&rdquo;
          </div>
        </div>

        {/* CTA. */}
        <div style={{ display: "flex", marginTop: "auto", padding: "26px 34px", borderRadius: 26, background: "#ffffff", color: "#0f172a", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 23, fontWeight: 700, color: "#2563eb" }}>{showRating ? `${talent.ratingAvg.toFixed(1)} / 5 · ${talent.ratingCount} happy fans` : "MADE FOR FANS"}</div>
            <div style={{ display: "flex", marginTop: 8, fontSize: 34, fontWeight: 800 }}>Book a video from {first}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 999, background: "#1d4ed8", color: "#ffffff", padding: "16px 26px", fontSize: 28, fontWeight: 700 }}>HEYLO</div>
        </div>

        <div style={{ display: "flex", marginTop: 18, fontSize: 20, color: "rgba(255,255,255,0.72)", textAlign: "center", justifyContent: "center" }}>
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
