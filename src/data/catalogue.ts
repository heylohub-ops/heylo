/**
 * Demo catalogue content for the Categories and Favourites pages.
 *
 * Category shapes mirror the planned Supabase `categories` table, and every
 * talent list is filtered from the shared mock `talents` array, so swapping in
 * real queries later only means replacing the helpers below.
 */
import {
  talents,
  type CategorySlug,
  type Talent,
} from "@/data/mock";

export type CategoryIconName = string;

export type CategoryTone =
  | "blue"
  | "violet"
  | "sky"
  | "rose"
  | "emerald"
  | "amber"
  | "fuchsia";

export interface CategoryProfile {
  slug: CategorySlug;
  name: string;
  tagline: string;
  description: string;
  icon: CategoryIconName;
  image: string;
  tone: CategoryTone;
  occasions: string[];
  featured?: boolean;
}

const avatar = (n: number) => `https://i.pravatar.cc/600?img=${n}`;

export const categoryProfiles: CategoryProfile[] = [
  {
    slug: "actors",
    name: "Actors",
    tagline: "Big-screen energy, sent personally.",
    description:
      "Screen favourites who can slip into character, wish someone happy birthday, or deliver a line you'll replay forever.",
    icon: "drama",
    image: avatar(12),
    tone: "violet",
    occasions: ["Birthdays", "Anniversaries", "Pep talks"],
    featured: true,
  },
  {
    slug: "creators",
    name: "Creators",
    tagline: "The internet's most familiar faces.",
    description:
      "Short-form stars, vloggers and trendsetters who know exactly how to make a message feel like it was made for one person.",
    icon: "sparkles",
    image: avatar(45),
    tone: "sky",
    occasions: ["Just because", "Shout-outs", "Weddings"],
  },
  {
    slug: "singers",
    name: "Singers",
    tagline: "A song, a line, a memory.",
    description:
      "Musicians who can sing a chorus, share a backstage hello, or turn a favourite lyric into a one-of-a-kind gift.",
    icon: "mic",
    image: avatar(33),
    tone: "rose",
    occasions: ["Anniversaries", "Eid", "Love notes"],
  },
  {
    slug: "cricketers",
    name: "Cricketers",
    tagline: "From the pitch to their phone.",
    description:
      "Cricket heroes with the perfect pep talk for match day, a birthday wish, or a message for the next generation of players.",
    icon: "trophy",
    image: avatar(53),
    tone: "emerald",
    occasions: ["Match day", "Pep talks", "Birthdays"],
  },
  {
    slug: "comedians",
    name: "Comedians",
    tagline: "Roasts, bits and belly laughs.",
    description:
      "Comedians who will tease the guest of honour, celebrate the office hero, or make an ordinary Tuesday unforgettable.",
    icon: "laugh",
    image: avatar(59),
    tone: "amber",
    occasions: ["Roasts", "Office fun", "Birthdays"],
  },
  {
    slug: "sports",
    name: "Sports stars",
    tagline: "A champion's voice in their corner.",
    description:
      "Athletes and sports personalities who can send motivation before a big final or celebrate a personal best.",
    icon: "medal",
    image: avatar(60),
    tone: "blue",
    occasions: ["Motivation", "Big finals", "Graduations"],
  },
  {
    slug: "hosts",
    name: "Hosts",
    tagline: "Warm, polished, made for the moment.",
    description:
      "Presenters and emcees who bring the energy of a live event to weddings, milestone parties and family celebrations.",
    icon: "megaphone",
    image: avatar(44),
    tone: "fuchsia",
    occasions: ["Weddings", "Mehndis", "Milestones"],
  },
  {
    slug: "financial-gurus",
    name: "Financial gurus",
    tagline: "Smart money moves, tailored to you.",
    description:
      "Investors, founders and finance voices who share sharp advice, career pep talks and milestone congratulations.",
    icon: "trending-up",
    image: avatar(69),
    tone: "emerald",
    occasions: ["Career advice", "Startups", "Milestones"],
  },
];

const bySlug = new Map(categoryProfiles.map((category) => [category.slug, category]));

const DEFAULT_TONES: CategoryTone[] = ["blue", "violet", "emerald", "amber", "sky", "rose", "fuchsia"];

/** Build a public CategoryProfile for any category stored in Supabase, merging curated metadata when present. */
export function toCategoryProfile(row: {
  slug: string;
  name: string;
  description?: string | null;
  icon?: string | null;
}): CategoryProfile {
  const curated = bySlug.get(row.slug);
  if (curated) {
    return {
      ...curated,
      name: row.name || curated.name,
      description: row.description?.trim() || curated.description,
      icon: row.icon?.trim() || curated.icon,
    };
  }
  const hash = Array.from(row.slug).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return {
    slug: row.slug,
    name: row.name,
    tagline: `Personalised videos from ${row.name.toLowerCase()}.`,
    description:
      row.description?.trim() ||
      `Explore ${row.name.toLowerCase()} on HEYLO for personalised video messages, shout-outs and advice.`,
    icon: row.icon?.trim() || "sparkles",
    image: avatar(11 + (hash % 58)),
    tone: DEFAULT_TONES[hash % DEFAULT_TONES.length],
    occasions: ["Birthdays", "Advice", "Shoutouts"],
  };
}

export function getCategoryProfile(slug: string): CategoryProfile | null {
  return bySlug.get(slug as CategorySlug) ?? null;
}

export function getTalentsForCategory(slug: CategorySlug): Talent[] {
  return talents.filter((talent) => talent.category === slug);
}

export function getCategoryStats(slug: CategorySlug, list: Talent[] = getTalentsForCategory(slug)) {
  const prices = list.map((talent) => talent.price);
  return {
    stars: list.length,
    fromPrice: prices.length ? Math.min(...prices) : 0,
    avgRating: list.length
      ? list.reduce((total, talent) => total + talent.rating, 0) / list.length
      : 0,
    instant: list.filter((talent) => talent.urgentAvailable).length,
  };
}

export const catalogueStats = {
  categories: categoryProfiles.length,
  stars: talents.length,
  instant: talents.filter((talent) => talent.urgentAvailable).length,
};
