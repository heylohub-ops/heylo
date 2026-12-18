/**
 * Public profile content for a single talent.
 *
 * The marketing site still runs on the shared demo catalogue, so everything
 * below is derived deterministically from `src/data/mock.ts` and can be
 * prerendered. When the Supabase `talents`, `services`, `talent_samples` and
 * `reviews` tables are wired up, replace these helpers with queries that return
 * the same shapes.
 */
import {
  getCategoryProfile,
  type CategoryProfile,
} from "@/data/catalogue";
import {
  reviews as featuredReviews,
  talents,
  type CategorySlug,
  type KnownCategorySlug,
  type Talent,
} from "@/data/mock";

export type TalentService = {
  id: string;
  name: string;
  description: string;
  price: number;
  deliveryHours: number;
  includes: string[];
  popular?: boolean;
  /** Urgent tier (delivered within the hour). */
  isUrgent?: boolean;
};

export type TalentSample = {
  id: string;
  title: string;
  occasion: string;
  duration: string;
  posterUrl: string;
  /** Playable file for real creator samples. */
  videoUrl?: string;
};

export type TalentReview = {
  id: string;
  author: string;
  occasion: string;
  rating: number;
  body: string;
  date: string;
  verified: boolean;
};

export type RatingBucket = { stars: number; count: number };

export type TalentProfile = Talent & {
  firstName: string;
  headline: string;
  bio: string;
  languages: string[];
  responseHours: number;
  ordersCompleted: number;
  repeatFanPct: number;
  services: TalentService[];
  samples: TalentSample[];
  reviewList: TalentReview[];
  ratingBreakdown: RatingBucket[];
  categoryProfile: CategoryProfile;
  /** Supabase talents.id for real creators; absent for demo stars. */
  talentId?: string;
};

type CategoryCopy = {
  role: string;
  vibe: string;
  headline: string;
  languages: string[];
};

const categoryCopy: Record<KnownCategorySlug, CategoryCopy> = {
  actors: {
    role: "an actor",
    vibe: "big-screen charm, character work and a voice fans already know",
    headline: "Actor · Birthdays, anniversaries & pep talks",
    languages: ["Urdu", "English"],
  },
  creators: {
    role: "a creator",
    vibe: "warm, unfiltered energy and the kind of shout-out people replay",
    headline: "Creator · Shout-outs, weddings & just-because",
    languages: ["Urdu", "English"],
  },
  singers: {
    role: "a singer",
    vibe: "a voice people already know by heart",
    headline: "Singer · Love notes, birthdays & Eid",
    languages: ["Urdu", "English"],
  },
  cricketers: {
    role: "a cricketer",
    vibe: "match-day stories and straight-talking motivation",
    headline: "Cricketer · Pep talks, match day & birthdays",
    languages: ["Urdu", "English"],
  },
  comedians: {
    role: "a comedian",
    vibe: "a roast that lands and a laugh that lasts",
    headline: "Comedian · Roasts, birthdays & office fun",
    languages: ["Urdu", "English"],
  },
  sports: {
    role: "a sports star",
    vibe: "champion-level motivation and a genuine love for the game",
    headline: "Sports star · Motivation, finals & graduations",
    languages: ["Urdu", "English"],
  },
  hosts: {
    role: "a host",
    vibe: "polished, feel-good hosting energy",
    headline: "Host · Weddings, mehndis & milestones",
    languages: ["Urdu", "English"],
  },
  "financial-gurus": {
    role: "a financial guru",
    vibe: "practical money insights, career advice and sharp perspective",
    headline: "Financial guru · Investing, startups & career advice",
    languages: ["Urdu", "English"],
  },
};

/** Default headline/languages for a category, used when a creator hasn't written their own. */
export function getCategoryCopy(category: CategorySlug): { headline: string; languages: string[] } {
  const copy = categoryCopy[category as KnownCategorySlug] ?? categoryCopy.creators;
  return { headline: copy.headline, languages: copy.languages };
}

const sampleTemplates: Omit<TalentSample, "id" | "posterUrl">[] = [
  { title: "Birthday surprise for a superfan", occasion: "Birthday", duration: "0:38" },
  { title: "Anniversary message for a lucky couple", occasion: "Anniversary", duration: "0:44" },
  { title: "Pep talk before the big final", occasion: "Motivation", duration: "0:51" },
  { title: "Eid surprise for the whole family", occasion: "Eid", duration: "0:33" },
  { title: "A birthday roast that lands", occasion: "Roast", duration: "0:47" },
  { title: "Just-because note for a friend", occasion: "Just because", duration: "0:29" },
];

const reviewBodies = [
  "Sent this to my mum for her birthday and she has watched it at least twenty times. Worth every rupee.",
  "I wasn't sure what to say, but the brief was easy to fill in. The video felt completely personal — my brother was speechless.",
  "Delivered earlier than promised and the quality was brilliant. This is my new go-to gift.",
  "The reaction was everything. Everyone at the party wanted the link.",
  "Funny, warm and exactly the tone I asked for. Already planning the next one.",
  "I've bought a lot of gifts that got a polite smile. This one got actual happy tears.",
  "Support helped me fix a typo in my brief and the star still delivered on time.",
  "Booked on a whim for our anniversary. My wife thought I'd hired a producer. Nope, just HEYLO.",
];

const reviewAuthors = [
  "Sana R.",
  "Hamza K.",
  "Mehwish A.",
  "Ali Z.",
  "Noor F.",
  "Fatima S.",
  "Bilal M.",
  "Zainab H.",
];

const reviewOccasions = [
  "Birthday",
  "Anniversary",
  "Pep talk",
  "Eid surprise",
  "Roast",
  "Just because",
  "Wedding",
  "Graduation",
];

const reviewDates = [
  "2 weeks ago",
  "1 month ago",
  "3 weeks ago",
  "2 months ago",
  "5 days ago",
  "6 weeks ago",
];

const posterFor = (index: number, position: number) =>
  `https://i.pravatar.cc/800?img=${20 + ((index * 3 + position) % 50)}`;

const roundPrice = (amount: number) => Math.max(500, Math.round(amount / 500) * 500);

function buildServices(talent: Talent): TalentService[] {
  return [
    {
      id: "personal",
      name: "Personal video",
      description:
        "A one-off message recorded for one person and one moment. Perfect for birthdays, pep talks and just-because surprises.",
      price: talent.price,
      deliveryHours: talent.deliveryHours,
      includes: ["Up to 60 seconds", "Personalised to your brief", "One revision included"],
      popular: true,
    },
    {
      id: "shoutout",
      name: "Birthday or shout-out",
      description:
        "A shorter, high-energy shout-out with their name and the occasion front and centre.",
      price: roundPrice(talent.price * 1.25),
      deliveryHours: Math.max(24, talent.deliveryHours - 24),
      includes: ["Up to 45 seconds", "Name + occasion", "Priority delivery"],
    },
    {
      id: "business",
      name: "Business or brand message",
      description:
        "A polished message for launches, team milestones and campaigns, with room for your brand mention.",
      price: roundPrice(talent.price * 2.2),
      deliveryHours: talent.deliveryHours + 48,
      includes: ["Up to 90 seconds", "Brand mention", "Commercial usage"],
    },
  ];
}

function buildSamples(talent: Talent, index: number): TalentSample[] {
  return Array.from({ length: 3 }, (_, position) => {
    const template = sampleTemplates[(index + position) % sampleTemplates.length];
    return {
      id: `${talent.id}-sample-${position}`,
      ...template,
      posterUrl: posterFor(index, position),
    };
  });
}

function buildReviews(talent: Talent, index: number): TalentReview[] {
  const featured: TalentReview[] = featuredReviews
    .filter((review) => review.talentName === talent.name)
    .map((review, position) => ({
      id: `featured-${review.id}`,
      author: review.author,
      occasion: review.occasion,
      rating: review.rating,
      body: review.body,
      date: reviewDates[position % reviewDates.length],
      verified: true,
    }));

  const generated: TalentReview[] = Array.from({ length: 4 }, (_, position) => {
    const pick = (index * 3 + position * 2) % reviewBodies.length;
    return {
      id: `${talent.id}-review-${position}`,
      author: reviewAuthors[pick],
      occasion: reviewOccasions[(index + position) % reviewOccasions.length],
      rating: position === 2 ? 4 : 5,
      body: reviewBodies[pick],
      date: reviewDates[(index + position) % reviewDates.length],
      verified: true,
    };
  });

  return [...featured, ...generated].slice(0, 4);
}

function buildRatingBreakdown(talent: Talent): RatingBucket[] {
  const total = talent.reviewCount;
  const five = Math.round(total * 0.82);
  const four = Math.round(total * 0.12);
  const three = Math.round(total * 0.04);
  const two = Math.max(0, Math.min(Math.round(total * 0.012), total - five - four - three));
  const one = Math.max(0, total - five - four - three - two);

  return [
    { stars: 5, count: five },
    { stars: 4, count: four },
    { stars: 3, count: three },
    { stars: 2, count: two },
    { stars: 1, count: one },
  ];
}

function buildProfile(talent: Talent, index: number): TalentProfile {
  const copy = categoryCopy[talent.category as KnownCategorySlug] ?? categoryCopy.creators;
  const categoryProfile = getCategoryProfile(talent.category);
  if (!categoryProfile) {
    throw new Error(`Missing category profile for ${talent.category}`);
  }

  const firstName = talent.name.split(/\s+/)[0];
  const bio = `${talent.name} is ${copy.role} on HEYLO, known for ${copy.vibe}. Every video is recorded personally — no scripts handed to a team, no copy-paste messages. Tell ${firstName} who it's for and what makes them special, and ${firstName} will turn it into a moment they replay.`;

  return {
    ...talent,
    firstName,
    headline: copy.headline,
    bio,
    languages: copy.languages,
    responseHours: Math.max(2, Math.round(talent.deliveryHours / 12)),
    ordersCompleted: Math.round(talent.reviewCount * 2.6) + 24,
    repeatFanPct: 82 + (index % 13),
    services: buildServices(talent),
    samples: buildSamples(talent, index),
    reviewList: buildReviews(talent, index),
    ratingBreakdown: buildRatingBreakdown(talent),
    categoryProfile,
  };
}

const profilesBySlug = new Map<string, TalentProfile>(
  talents.map((talent, index) => [talent.slug, buildProfile(talent, index)] as const),
);

export const talentProfileSlugs = talents.map((talent) => talent.slug);

export function getTalentProfile(slug: string): TalentProfile | null {
  return profilesBySlug.get(slug) ?? null;
}

/** Same-category stars first, then the highest-rated names from the rest of the catalogue. */
export function getRelatedTalents(talent: Talent, limit = 4): Talent[] {
  const sameCategory = talents.filter(
    (item) => item.slug !== talent.slug && item.category === talent.category,
  );
  const rest = talents
    .filter((item) => item.slug !== talent.slug && item.category !== talent.category)
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);

  return [...sameCategory, ...rest].slice(0, limit);
}
