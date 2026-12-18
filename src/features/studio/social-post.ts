export type PromoteTalent = {
  displayName: string;
  headline: string | null;
  slug: string;
  avatarUrl?: string | null;
  ratingAvg?: number;
  ratingCount?: number;
};

export const POST_STYLES = {
  cobalt: {
    label: "Cobalt",
    description: "Polished and premium",
    swatch: "linear-gradient(135deg, #06122d, #2563eb)",
    background: "linear-gradient(145deg, #06122d 0%, #123a8f 55%, #2563eb 100%)",
    glow: "#3b82f6",
    accent: "#93c5fd",
    highlight: "#dbeafe",
  },
  sunset: {
    label: "Sunset",
    description: "Warm and celebratory",
    swatch: "linear-gradient(135deg, #3b0764, #f97316)",
    background: "linear-gradient(145deg, #2a0a35 0%, #8b2547 52%, #f97316 100%)",
    glow: "#fb923c",
    accent: "#fcd34d",
    highlight: "#ffedd5",
  },
  midnight: {
    label: "Midnight",
    description: "Bold and cinematic",
    swatch: "linear-gradient(135deg, #020617, #7c3aed)",
    background: "linear-gradient(145deg, #020617 0%, #172554 48%, #6d28d9 100%)",
    glow: "#8b5cf6",
    accent: "#c4b5fd",
    highlight: "#ede9fe",
  },
} as const;

export type PostStyle = keyof typeof POST_STYLES;
export const POST_STYLE_KEYS = Object.keys(POST_STYLES) as PostStyle[];

export const CAPTION_TONES = ["warm", "hype", "short"] as const;
export type CaptionTone = (typeof CAPTION_TONES)[number];

export const CAPTION_TONE_LABELS: Record<CaptionTone, string> = {
  warm: "Warm",
  hype: "Hype",
  short: "Short",
};

export function normalizePostStyle(value: string | null): PostStyle {
  return value && value in POST_STYLES ? (value as PostStyle) : "cobalt";
}

export function normalizeImageMessage(value: string | null): string {
  return (value ?? "").trim().slice(0, 80);
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "Your star";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length ? parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "") : ["H"]).join("") || "H";
}

/** Keeps long names/headlines inside the poster instead of overflowing it. */
export function shorten(value: string, max: number): string {
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export function buildProfilePath(slug: string): string {
  return `/t/${slug}`;
}

export function buildCaption(talent: PromoteTalent, tone: CaptionTone, origin: string): string {
  const name = talent.displayName.trim() || "Your favourite star";
  const first = firstName(name);
  const link = `${origin.replace(/\/+$/, "")}${buildProfilePath(talent.slug)}`;
  const hashtag = name.replace(/[^a-z0-9]/gi, "") || "Star";

  if (tone === "hype") {
    return `${name} is on HEYLO! Your favourite moments just got more personal.\n\nAsk ${first} for a video message and make someone's day unforgettable: ${link}\n\n#HEYLO #${hashtag} #PersonalVideoMessage`;
  }
  if (tone === "short") {
    return `Personal video messages from ${name} are live on HEYLO. Request yours: ${link}`;
  }
  return `Guess who's recording personal video messages? ${name} is on HEYLO! Whether it's a birthday, a pep talk or just because, ${first} can make it feel one-of-a-kind.\n\nSend a request: ${link}\n\n#HEYLO #${hashtag} #PersonalVideoMessages`;
}
