import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Clock,
  Globe2,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Star,
  Video,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { TalentCard } from "@/components/shared/talent-card";
import { TalentPortrait } from "@/components/shared/talent-portrait";
import { buttonClass } from "@/components/ui/button";
import { CategoryIcon, categoryTone } from "@/features/catalogue/components/category-icon";
import { isNewCreator } from "@/features/catalogue/rating";
import { getRelatedTalents, talentProfileSlugs, type TalentProfile } from "@/data/talent-profile";
import { getPublicTalentProfile, getTalentAvailability } from "@/features/catalogue/queries";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { ProfileViewTracker } from "@/features/catalogue/components/profile-view-tracker";
import { cn, formatServicePrice } from "@/lib/utils";

type TalentPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return talentProfileSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: TalentPageProps): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicTalentProfile(slug);
  if (!profile) return { title: "Star not found | HEYLO" };

  const priceLabel = formatServicePrice(profile.price, profile.services.length > 0);
  const description = `Book ${profile.name} for a personalised video — ${profile.headline.toLowerCase()}. ${priceLabel} on HEYLO.`;

  return {
    title: `${profile.name} — ${profile.categoryLabel} | HEYLO`,
    description,
    openGraph: {
      title: `${profile.name} on HEYLO`,
      description,
      ...(profile.avatarUrl ? { images: [{ url: profile.avatarUrl, width: 600, height: 600, alt: profile.name }] } : {}),
    },
  };
}

export default async function TalentProfilePage({ params }: TalentPageProps) {
  const { slug } = await params;
  const profile = await getPublicTalentProfile(slug);
  if (!profile) notFound();
  const bookable = profile.demo ? false : (await getTalentAvailability(slug)).accepting;

  const category = profile.categoryProfile;
  const tone = categoryTone[category.tone];
  const related = getRelatedTalents(profile);

  return (
    <>
      {profile.talentId && !profile.demo && <ProfileViewTracker slug={profile.slug} />}
      <ProfileHero profile={profile} tone={tone} />

      <MobileBookBar profile={profile} bookable={bookable} />

      <section className="py-9 sm:py-12">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
            <div className="min-w-0 space-y-10">
              <AboutSection profile={profile} />
              <ServicesSection profile={profile} bookable={bookable} />
              {profile.samples.length > 0 && <SamplesSection profile={profile} />}
              <ReviewsSection profile={profile} />
            </div>
            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <BookingCard profile={profile} bookable={bookable} />
              <TrustCard />
            </aside>
          </div>
        </Container>
      </section>

      <section className="border-t border-border/60 bg-surface-2/30 py-9 sm:py-12">
        <Container>
          <SectionHeading
            title="More stars for your moment"
            subtitle={`More ${category.name.toLowerCase()} and a few other favourites from the catalogue.`}
            action={
              <Link href={`/c/${category.slug}`} className={buttonClass("outline", "shrink-0")}>
                All {category.name.toLowerCase()}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((talent) => (
              <TalentCard key={talent.id} talent={talent} />
            ))}
          </div>

          <Link
            href={`/c/${category.slug}`}
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to {category.name}
          </Link>
        </Container>
      </section>
    </>
  );
}

function ProfileHero({
  profile,
  tone,
}: {
  profile: TalentProfile;
  tone: { icon: string; soft: string; glow: string };
}) {
  const category = profile.categoryProfile;
  const isNew = isNewCreator(profile);

  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand/15 via-bg to-bg"
      />
      <div
        aria-hidden
        className={cn("pointer-events-none absolute -right-24 -top-24 size-80 rounded-full blur-3xl", tone.glow)}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 bottom-0 size-64 rounded-full bg-accent/10 blur-3xl"
      />

      <Container className="relative py-8 sm:py-10">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Categories", href: "/categories" },
            { label: category.name, href: `/c/${category.slug}` },
            { label: profile.name },
          ]}
        />

        <div className="mt-6 grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:flex sm:items-center sm:gap-5">
          <div className="relative size-24 shrink-0 overflow-hidden rounded-3xl border-4 border-surface bg-surface-2 shadow-2xl shadow-brand/20 sm:size-36">
            <TalentPortrait
              src={profile.avatarUrl}
              alt={profile.name}
              priority
              sizes="(max-width: 640px) 96px, 144px"
            />
          </div>

          <div className="contents sm:block sm:min-w-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <Link
                  href={`/c/${category.slug}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold transition hover:border-brand/50",
                    tone.soft,
                    tone.icon,
                  )}
                >
                  <CategoryIcon name={category.icon} className="size-3.5" />
                  {profile.categoryLabel}
                </Link>
                {profile.urgentAvailable && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 text-[11px] font-semibold text-gold">
                    <Zap className="size-3.5" aria-hidden />
                    1hr delivery
                  </span>
                )}
                {profile.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand-soft/50 px-2.5 py-1 text-[11px] font-semibold text-brand">
                    <BadgeCheck className="size-3.5" aria-hidden />
                    Verified star
                  </span>
                )}
              </div>

              <h1 className="mt-1.5 flex flex-wrap items-center gap-1.5 text-2xl font-extrabold tracking-tight text-fg sm:mt-2 sm:gap-2 sm:text-5xl">
                {profile.name}
                {profile.verified && (
                  <BadgeCheck className="size-5 shrink-0 text-brand sm:size-8" aria-label="Verified" />
                )}
              </h1>

              <p className="mt-1 max-w-2xl text-xs font-medium leading-snug text-fg/80 sm:mt-2 sm:text-base sm:leading-normal">
                {profile.headline}
              </p>
            </div>

            <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted sm:mt-3 sm:text-sm">
              {isNew ? (
                <span className="inline-flex items-center rounded-full border border-brand/30 bg-brand-soft/60 px-2.5 py-0.5 text-xs font-semibold text-brand">
                  New on HEYLO
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Star className="size-4 fill-gold text-gold" aria-hidden />
                  <span className="font-semibold text-fg">{profile.rating.toFixed(1)}</span>
                  <span>({profile.reviewCount} reviews)</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4" aria-hidden />
                Delivers in {profile.deliveryHours}h
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="size-4" aria-hidden />
                {profile.languages.join(" · ")}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <ProfileStat
            icon={Star}
            label="Rating"
            value={isNew ? "New" : profile.rating.toFixed(1)}
            hint={isNew ? "Under 5 orders" : "Verified reviews"}
          />
          <ProfileStat
            icon={Video}
            label="Requests Fulfilled"
            value={isNew ? "New" : profile.ordersCompleted.toLocaleString("en-PK")}
            hint={isNew ? "Just joined HEYLO" : "Completed requests"}
          />
          <ProfileStat icon={Clock} label="Replies in" value={`${profile.responseHours}h`} hint="Typical response" />
          <ProfileStat
            icon={Repeat2}
            label="Repeat fans"
            value={profile.repeatFanPct ? `${profile.repeatFanPct}%` : "New"}
            hint={profile.repeatFanPct ? "Come back for more" : "Just joined HEYLO"}
          />
        </div>
      </Container>
    </section>
  );
}

function ProfileStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface/80 p-4 backdrop-blur">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
        <Icon className="size-3.5 text-brand" aria-hidden />
        {label}
      </p>
      <p className="mt-1 text-xl font-extrabold tracking-tight text-fg tabular-nums sm:text-2xl">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{hint}</p>
    </div>
  );
}

/** Why a profile can't be booked, or null when it can. */
function unavailableReason(profile: TalentProfile, bookable: boolean): string | null {
  if (bookable) return null;
  if (profile.demo) return "Demo star · not bookable";
  if (profile.services.length === 0) return "Pricing coming soon";
  return "Not taking requests right now";
}

function UnavailableBadge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-xl border border-border bg-surface-2 px-4 py-2.5 text-sm font-semibold text-muted",
        className,
      )}
    >
      {label}
    </span>
  );
}

function MobileBookBar({ profile, bookable }: { profile: TalentProfile; bookable: boolean }) {
  const reason = unavailableReason(profile, bookable);
  return (
    <div className="sticky top-16 z-40 border-b border-border/60 bg-surface/95 backdrop-blur lg:hidden">
      <Container className="flex items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Starting at</p>
          <p className="text-lg font-extrabold tracking-tight text-fg">
            {formatServicePrice(profile.price, profile.services.length > 0)}
          </p>
          <p className="text-[11px] text-muted">Delivered in {profile.deliveryHours}h</p>
        </div>
        {reason ? (
          <UnavailableBadge label={reason} className="shrink-0 text-xs" />
        ) : (
          <Link href={`/book/${profile.slug}`} className={buttonClass("primary", "shrink-0")}>
            Get your moment
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
      </Container>
    </div>
  );
}

const BEST_FOR_PILLS = [
  "border-violet-500/40 bg-gradient-to-r from-violet-500/15 via-fuchsia-500/15 to-purple-500/10 text-violet-700 shadow-sm shadow-violet-500/10 dark:border-violet-400/40 dark:from-violet-500/20 dark:to-fuchsia-500/20 dark:text-violet-200",
  "border-rose-500/40 bg-gradient-to-r from-rose-500/15 via-pink-500/15 to-orange-500/10 text-rose-700 shadow-sm shadow-rose-500/10 dark:border-rose-400/40 dark:from-rose-500/20 dark:to-pink-500/20 dark:text-rose-200",
  "border-amber-500/45 bg-gradient-to-r from-amber-500/18 via-orange-500/15 to-yellow-500/10 text-amber-800 shadow-sm shadow-amber-500/10 dark:border-amber-400/40 dark:from-amber-500/20 dark:to-orange-500/20 dark:text-amber-200",
  "border-sky-500/40 bg-gradient-to-r from-sky-500/15 via-blue-500/15 to-indigo-500/10 text-sky-700 shadow-sm shadow-sky-500/10 dark:border-sky-400/40 dark:from-sky-500/20 dark:to-blue-500/20 dark:text-sky-200",
  "border-emerald-500/40 bg-gradient-to-r from-emerald-500/15 via-teal-500/15 to-cyan-500/10 text-emerald-700 shadow-sm shadow-emerald-500/10 dark:border-emerald-400/40 dark:from-emerald-500/20 dark:to-teal-500/20 dark:text-emerald-200",
] as const;

function AboutSection({ profile }: { profile: TalentProfile }) {
  return (
    <section aria-labelledby="about-title">
      <h2 id="about-title" className="text-2xl font-extrabold tracking-tight text-fg">
        About {profile.firstName}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{profile.bio}</p>

      <div className="mt-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-fg/70">Best for</p>
        <ul className="mt-2.5 flex flex-wrap gap-2.5">
          {profile.categoryProfile.occasions.map((occasion, i) => (
            <li
              key={occasion}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-transform hover:-translate-y-0.5",
                BEST_FOR_PILLS[i % BEST_FOR_PILLS.length],
              )}
            >
              <Sparkles className="size-3.5 shrink-0" aria-hidden />
              {occasion}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ServicesSection({ profile, bookable }: { profile: TalentProfile; bookable: boolean }) {
  return (
    <section id="services" aria-labelledby="services-title" className="scroll-mt-24">
      <SectionHeading
        title={<span id="services-title">Ways to book {profile.firstName}</span>}
        subtitle="Pick the format that fits your moment. Every option is recorded personally."
      />

      {profile.services.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
          {profile.firstName} hasn&apos;t published booking packages yet. Check back soon.
        </div>
      ) : (
        <ul className="grid gap-4">
          {profile.services.map((service) => (
            <li
              key={service.id}
              className={cn(
                "relative overflow-hidden rounded-2xl p-5",
                service.isUrgent
                  ? "instant-card"
                  : cn("border bg-surface", service.popular ? "border-brand/50 ring-1 ring-brand/20" : "border-border"),
              )}
            >
              {service.isUrgent && (
                <>
                  <Zap className="pointer-events-none absolute -bottom-6 -right-4 size-32 rotate-12 fill-orange-500/10 text-orange-500/15" aria-hidden />
                  <p className="relative mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-white shadow-md">
                    <Zap className="instant-bolt size-3.5 fill-current" aria-hidden />
                    Instant · delivered in a flash
                  </p>
                </>
              )}
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-fg">{service.name}</h3>
                    {service.popular && (
                      <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white dark:text-slate-950">
                        Most booked
                      </span>
                    )}
                  </div>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">{service.description}</p>
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                    {service.includes.map((item) => (
                      <li key={item} className="inline-flex items-center gap-1">
                        <Check className="size-3.5 text-brand" aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="shrink-0 sm:text-right">
                  <p className="text-xl font-extrabold tracking-tight text-fg">{formatServicePrice(service.price)}</p>
                  <p className="mt-0.5 text-xs text-muted">Delivered in {service.deliveryHours}h</p>
                  {bookable ? (
                    <Link
                      href={`/book/${profile.slug}?service=${service.id}`}
                      className={buttonClass(
                        service.popular || service.isUrgent ? "primary" : "outline",
                        cn(
                          "mt-3 w-full sm:w-auto",
                          service.isUrgent &&
                            "bg-gradient-to-r from-orange-500 to-rose-500 font-extrabold text-white shadow-lg shadow-orange-500/40 transition hover:scale-105 hover:brightness-110 dark:text-white",
                        ),
                      )}
                    >
                      Get your moment
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SamplesSection({ profile }: { profile: TalentProfile }) {
  return (
    <section aria-labelledby="samples-title">
      <SectionHeading
        title={<span id="samples-title">A look at {profile.firstName}&apos;s videos</span>}
        subtitle="A few recent requests. Yours gets the same personal treatment."
      />

      <ul className="grid gap-4 sm:grid-cols-3">
        {profile.samples.map((sample) => (
          <li
            key={sample.id}
            className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
              {sample.videoUrl ? (
                <video
                  src={sample.videoUrl}
                  poster={sample.posterUrl || undefined}
                  controls
                  preload="metadata"
                  playsInline
                  className="size-full object-cover"
                />
              ) : (
                <>
                  <TalentPortrait
                    src={sample.posterUrl}
                    alt=""
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" aria-hidden />
                </>
              )}
              <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-black">
                Sample
              </span>
              {sample.duration && (
                <span className="absolute right-2.5 top-2.5 rounded-full bg-black/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">
                  {sample.duration}
                </span>
              )}
              {!sample.videoUrl && (
                <div className="absolute inset-x-3 bottom-3 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-white/70">{sample.occasion}</p>
                  <p className="mt-0.5 text-sm font-bold leading-snug">{sample.title}</p>
                </div>
              )}
            </div>
            {sample.videoUrl && <p className="px-3 py-2.5 text-sm font-semibold text-fg">{sample.title}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReviewsSection({ profile }: { profile: TalentProfile }) {
  const isNew = isNewCreator(profile);
  return (
    <section aria-labelledby="reviews-title">
      <SectionHeading
        title={<span id="reviews-title">What fans say</span>}
        subtitle="Every review comes from a completed HEYLO booking."
        action={
          isNew ? (
            <span className="inline-flex items-center self-start rounded-full border border-brand/30 bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand sm:self-auto">
              New creator
            </span>
          ) : (
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-surface px-4 py-2 sm:self-auto">
              <Star className="size-4 fill-gold text-gold" aria-hidden />
              <p className="text-sm text-muted">
                <span className="font-bold text-fg">{profile.rating.toFixed(1)}</span> from{" "}
                <span className="font-semibold text-fg">{profile.reviewCount}</span> reviews
              </p>
            </div>
          )
        }
      />

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        {isNew ? (
          <div className="rounded-2xl border border-border bg-surface p-5">
            <span className="inline-flex items-center rounded-full border border-brand/30 bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
              New
            </span>
            <p className="mt-3 text-sm font-semibold text-fg">No public rating yet</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Ratings unlock after a creator completes 5 orders on HEYLO.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-4xl font-extrabold tracking-tight text-fg">{profile.rating.toFixed(1)}</p>
            <Stars rating={Math.round(profile.rating)} className="mt-1" />
            <p className="mt-1 text-xs text-muted">{profile.reviewCount} verified reviews</p>

            <ul className="mt-4 space-y-2">
              {profile.ratingBreakdown.map((bucket) => {
                const pct = profile.reviewCount ? Math.round((bucket.count / profile.reviewCount) * 100) : 0;
                return (
                  <li key={bucket.stars} className="flex items-center gap-2 text-[11px] text-muted">
                    <span className="w-6 tabular-nums">{bucket.stars}★</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                      <span className="block h-full rounded-full bg-gold" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="w-8 text-right tabular-nums">{bucket.count}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {profile.reviewList.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-5 text-sm text-muted">
            No reviews yet. Be the first to book {profile.firstName} and share how it went.
          </p>
        )}
        <ul className="grid gap-4 sm:grid-cols-2">
          {profile.reviewList.map((review) => (
            <li key={review.id} className="flex flex-col rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <Stars rating={review.rating} />
                <span className="text-[11px] text-muted">{review.date}</span>
              </div>
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-fg/90">“{review.body}”</blockquote>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                <div>
                  <p className="text-xs font-semibold text-fg">{review.author}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{review.occasion}</p>
                </div>
                {review.verified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand">
                    <BadgeCheck className="size-3.5" aria-hidden />
                    Verified
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function BookingCard({ profile, bookable }: { profile: TalentProfile; bookable: boolean }) {
  const reason = unavailableReason(profile, bookable);
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl shadow-brand/5">
      <div className="border-b border-border bg-surface-2/50 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Starting at</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight text-fg">
          {formatServicePrice(profile.price, profile.services.length > 0)}
        </p>
        <p className="mt-1 text-sm text-muted">
          Personal video · delivered in {profile.deliveryHours}h
        </p>
      </div>

      <div className="p-5">
        {reason ? (
          <div>
            <UnavailableBadge label={reason} className="w-full" />
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {profile.demo
                ? "This profile is part of our demo catalogue. Browse real HEYLO creators to place an order."
                : profile.services.length === 0
                  ? `${profile.firstName} hasn't set up booking prices yet. Check back soon.`
                  : `${profile.firstName} has paused new requests. Check back soon.`}
            </p>
            {profile.demo && (
              <Link href="/browse" className={buttonClass("outline", "mt-3 w-full")}>
                Browse creators
              </Link>
            )}
          </div>
        ) : (
          <Link href={`/book/${profile.slug}`} className={buttonClass("primary", "w-full")}>
            Get your moment
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
        <FavoriteButton talentId={profile.id} talentName={profile.name} variant="pill" className="mt-2.5 w-full justify-center" />

        <ul className="mt-4 space-y-2.5 text-sm text-muted">
          {["Made just for your moment", "One revision included", "Secure PKR checkout"].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <Check className="size-4 shrink-0 text-brand" aria-hidden />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand/20 bg-brand-soft/40 p-3 text-xs leading-relaxed text-muted">
          <Zap className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <p>
            {profile.urgentAvailable
              ? "Usually replies within an hour. Share your brief after booking — it takes about two minutes."
              : `Usually replies within ${profile.responseHours} hours. Share your brief after booking — it takes about two minutes.`}
          </p>
        </div>
      </div>
    </div>
  );
}

function TrustCard() {
  const promises = [
    "Every star is reviewed by HEYLO before going live.",
    "Payments are held securely until the video is delivered.",
    "Support is here if anything isn't quite right.",
  ];

  return (
    <div className="rounded-2xl border border-border bg-surface-2/50 p-5">
      <h2 className="flex items-center gap-2 text-sm font-bold text-fg">
        <ShieldCheck className="size-4 text-brand" aria-hidden />
        Book with confidence
      </h2>
      <ul className="mt-3 space-y-2.5">
        {promises.map((promise) => (
          <li key={promise} className="flex gap-2 text-xs leading-relaxed text-muted">
            <Check className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
            {promise}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <div className={cn("flex gap-0.5", className)} role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden
          className={index < rating ? "size-4 fill-gold text-gold" : "size-4 text-border"}
        />
      ))}
    </div>
  );
}
