import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  categoryProfiles,
  getCategoryProfile,
  toCategoryProfile,
  type CategoryProfile,
} from "@/data/catalogue";
import { talents as demoTalents, type CategorySlug, type Talent } from "@/data/mock";
import {
  getCategoryCopy,
  getTalentProfile,
  type RatingBucket,
  type TalentProfile,
  type TalentReview,
  type TalentSample,
  type TalentService,
} from "@/data/talent-profile";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";
import { publicFileUrl } from "@/lib/supabase/storage";

/** Cache tag for everything on the public site that shows creator data. */
export const TALENTS_TAG = "talents";

const PLACEHOLDER_AVATAR = "";

/** Active public categories from Supabase, merged with curated metadata (falls back to static list). */
export async function getPublicCategories(): Promise<CategoryProfile[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("categories");

  if (!isSupabaseConfigured) return categoryProfiles;
  const { data, error } = await createPublicClient()
    .from("categories")
    .select("slug, name, description, icon")
    .eq("active", true)
    .order("sort_order")
    .order("name");
  if (error) {
    console.error("getPublicCategories failed", error);
    return categoryProfiles;
  }
  const rows = (data ?? []) as { slug: string; name: string; description: string | null; icon: string | null }[];
  return rows.length ? rows.map(toCategoryProfile) : categoryProfiles;
}

export async function getPublicCategoryProfile(slug: string): Promise<CategoryProfile | null> {
  const all = await getPublicCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

type ServiceRow = {
  id: string;
  title: string;
  description: string | null;
  price_pkr: number;
  is_urgent: boolean;
  delivery_hours: number | null;
  delivery_minutes: number | null;
  sort_order: number;
};

export type TalentRow = {
  id: string;
  slug: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  avatar_path: string | null;
  is_verified: boolean;
  accepting_requests: boolean;
  away_until: string | null;
  response_time_hours: number | null;
  rating_avg: number | string;
  rating_count: number;
  talent_categories: { is_primary: boolean; categories: { slug: string; name: string } | null }[] | null;
  services: ServiceRow[] | null;
};

export const TALENT_SELECT = `id, slug, display_name, headline, bio, avatar_path, is_verified, accepting_requests,
  away_until, response_time_hours, rating_avg, rating_count,
  talent_categories(is_primary, categories(slug, name)),
  services(id, title, description, price_pkr, is_urgent, delivery_hours, delivery_minutes, sort_order)`;

function primaryCategory(row: TalentRow): { slug: CategorySlug; label: string } {
  const links = row.talent_categories ?? [];
  const pick = links.find((link) => link.is_primary && link.categories) ?? links.find((link) => link.categories);
  const slug = pick?.categories?.slug;
  if (slug) {
    return { slug: slug as CategorySlug, label: pick?.categories?.name ?? slug };
  }
  return { slug: "creators", label: pick?.categories?.name ?? "Creators" };
}

function serviceHours(service: ServiceRow): number {
  if (service.is_urgent) return Math.max(1, Math.ceil((service.delivery_minutes ?? 60) / 60));
  return service.delivery_hours ?? 72;
}

function sortedServices(row: TalentRow): ServiceRow[] {
  return [...(row.services ?? [])].sort(
    (a, b) => Number(a.is_urgent) - Number(b.is_urgent) || a.sort_order - b.sort_order || a.price_pkr - b.price_pkr,
  );
}

export function toTalent(row: TalentRow): Talent {
  const services = sortedServices(row);
  const standard = services.filter((service) => !service.is_urgent);
  const base = standard.length ? standard : services;
  const cheapest = base.length
    ? base.reduce((min, service) => (service.price_pkr < min.price_pkr ? service : min), base[0])
    : null;
  const category = primaryCategory(row);

  return {
    id: row.id,
    slug: row.slug,
    name: row.display_name,
    category: category.slug,
    categoryLabel: category.label,
    avatarUrl: publicFileUrl("avatars", row.avatar_path) ?? PLACEHOLDER_AVATAR,
    price: cheapest ? cheapest.price_pkr : 0,
    rating: Number(row.rating_avg) || 0,
    reviewCount: row.rating_count,
    deliveryHours: cheapest ? serviceHours(cheapest) : 72,
    verified: row.is_verified,
    urgentAvailable: services.some((service) => service.is_urgent),
    hasServices: services.length > 0,
  };
}

/** Approved creators, mapped to the catalogue card shape (bookable creators with services first). */
export async function getPublicTalents(): Promise<Talent[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TALENTS_TAG);

  if (!isSupabaseConfigured) return [];
  const { data, error } = await createPublicClient()
    .from("talents")
    .select(TALENT_SELECT)
    .eq("status", "approved")
    .order("is_featured", { ascending: false })
    .order("rating_avg", { ascending: false })
    .limit(500);
  if (error) {
    console.error("getPublicTalents failed", error);
    return [];
  }
  return ((data ?? []) as unknown as TalentRow[])
    .map(toTalent)
    .sort((a, b) => Number(b.hasServices !== false) - Number(a.hasServices !== false));
}

/** Real creators first, then the demo catalogue (a real slug wins over a demo one). */
export async function getCatalogueTalents(): Promise<Talent[]> {
  const real = await getPublicTalents();
  const slugs = new Set(real.map((talent) => talent.slug));
  return [...real, ...demoTalents.filter((talent) => !slugs.has(talent.slug))];
}

export async function getCatalogueTalentsForCategory(slug: CategorySlug): Promise<Talent[]> {
  return (await getCatalogueTalents()).filter((talent) => talent.category === slug);
}

const relativeDate = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function timeAgo(iso: string): string {
  const days = Math.round((Date.parse(iso) - Date.now()) / 86_400_000);
  if (days > -1) return "Today";
  if (days > -14) return relativeDate.format(days, "day");
  if (days > -60) return relativeDate.format(Math.round(days / 7), "week");
  return relativeDate.format(Math.round(days / 30), "month");
}

/** Full public profile for an approved creator, in the same shape as the demo profiles. */
async function getRealTalentProfile(slug: string): Promise<TalentProfile | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TALENTS_TAG);

  if (!isSupabaseConfigured) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("talents")
    .select(TALENT_SELECT)
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  if (error) console.error("getRealTalentProfile failed", error);
  if (!data) return null;

  const row = data as unknown as TalentRow;
  const talent = toTalent(row);

  const [samplesRes, reviewsRes] = await Promise.all([
    supabase
      .from("talent_samples")
      .select("id, caption, storage_path")
      .eq("talent_id", row.id)
      .order("sort_order")
      .order("created_at")
      .limit(6),
    supabase
      .from("reviews")
      .select("id, rating, body, created_at")
      .eq("talent_id", row.id)
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const categoryProfile =
    (await getPublicCategoryProfile(talent.category)) ??
    getCategoryProfile(talent.category) ??
    getCategoryProfile("creators");
  if (!categoryProfile) return null;
  const copy = getCategoryCopy(talent.category);
  const firstName = talent.name.split(/\s+/)[0];

  const services: TalentService[] = sortedServices(row).map((service, index) => ({
    id: service.id,
    name: service.title,
    description:
      service.description ??
      (service.is_urgent
        ? `Need it fast? ${firstName} records and delivers within the hour.`
        : `A personal video recorded by ${firstName} for one person and one moment.`),
    price: service.price_pkr,
    deliveryHours: serviceHours(service),
    includes: service.is_urgent
      ? [`Delivered in ${service.delivery_minutes ?? 60} minutes`, "Personalised to your brief"]
      : ["Personalised to your brief", "Watch and download any time"],
    popular: index === 0 && !service.is_urgent,
    isUrgent: service.is_urgent,
  }));

  const samples: TalentSample[] = ((samplesRes.data ?? []) as { id: string; caption: string | null; storage_path: string }[])
    .map((sample) => ({
      id: sample.id,
      title: sample.caption || `A video from ${firstName}`,
      occasion: "Sample",
      duration: "",
      posterUrl: talent.avatarUrl,
      videoUrl: publicFileUrl("samples", sample.storage_path) ?? undefined,
    }))
    .filter((sample) => sample.videoUrl);

  const reviewRows = (reviewsRes.data ?? []) as { id: string; rating: number; body: string | null; created_at: string }[];
  const reviewList: TalentReview[] = reviewRows
    .filter((review) => review.body)
    .slice(0, 6)
    .map((review) => ({
      id: review.id,
      author: "Verified fan",
      occasion: "HEYLO order",
      rating: review.rating,
      body: review.body ?? "",
      date: timeAgo(review.created_at),
      verified: true,
    }));
  const ratingBreakdown: RatingBucket[] = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviewRows.filter((review) => review.rating === stars).length,
  }));

  return {
    ...talent,
    talentId: row.id,
    firstName,
    headline: row.headline || copy.headline,
    bio:
      row.bio ||
      `${talent.name} records personal videos on HEYLO. Tell ${firstName} who it's for and what makes them special, and they'll turn it into a moment worth replaying.`,
    languages: copy.languages,
    responseHours: row.response_time_hours ?? Math.max(2, Math.round(talent.deliveryHours / 12)),
    // Completed bookings aren't publicly readable; published reviews are the best public proxy.
    ordersCompleted: talent.reviewCount,
    repeatFanPct: 0,
    services,
    samples,
    reviewList,
    ratingBreakdown,
    categoryProfile,
  };
}

/** Real creator profile if one exists for this slug, otherwise the demo profile (or null). */
export async function getPublicTalentProfile(slug: string): Promise<TalentProfile | null> {
  return (await getRealTalentProfile(slug)) ?? getTalentProfile(slug);
}

/** Whether a real creator is currently taking requests (paused / away creators can't be booked). */
export async function getTalentAvailability(slug: string): Promise<{ accepting: boolean }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TALENTS_TAG);

  if (!isSupabaseConfigured) return { accepting: false };
  const { data } = await createPublicClient()
    .from("talents")
    .select("accepting_requests, away_until, services(id)")
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  if (!data) return { accepting: false };
  const awayUntil = data.away_until ? Date.parse(data.away_until as string) : 0;
  const hasService = Array.isArray((data as { services?: unknown[] }).services)
    ? ((data as { services: unknown[] }).services.length > 0)
    : false;
  // Evaluated at cache time; the RPC re-checks at order time, so a stale "accepting" is safe.
  return { accepting: Boolean(data.accepting_requests) && hasService && !(awayUntil > Date.now()) };
}
