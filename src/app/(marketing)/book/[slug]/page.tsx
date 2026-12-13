import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  Lock,
  RefreshCw,
  Star,
  Zap,
} from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { TalentPortrait } from "@/components/shared/talent-portrait";
import { talentProfileSlugs, type TalentProfile } from "@/data/talent-profile";
import { getPublicTalentProfile, getTalentAvailability } from "@/features/catalogue/queries";
import { BookingWizard } from "@/features/booking/components/booking-wizard";
import { isNewCreator } from "@/features/catalogue/rating";
import type { BookingTalent } from "@/features/booking/models";
import { getMyWalletBalance, getWalletFees } from "@/features/wallet/queries";
import { buttonClass } from "@/components/ui/button";
import { formatServicePrice } from "@/lib/utils";

type BookPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return talentProfileSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: BookPageProps): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicTalentProfile(slug);
  if (!profile) return { title: "Booking not found | HEYLO" };

  return {
    title: `Book ${profile.name} | HEYLO`,
    description: `Request a personalised video from ${profile.name} on HEYLO. Add your brief, choose a delivery date and check out securely.`,
    robots: { index: false, follow: true },
  };
}

export default async function BookPage({ params }: BookPageProps) {
  const { slug } = await params;
  const profile = await getPublicTalentProfile(slug);
  if (!profile) notFound();

  const category = profile.categoryProfile;
  const accepting = profile.talentId ? (await getTalentAvailability(slug)).accepting : false;
  const talent: BookingTalent | null = profile.talentId && accepting ? {
    talentId: profile.talentId,
    slug: profile.slug,
    name: profile.name,
    firstName: profile.firstName,
    avatarUrl: profile.avatarUrl,
    categoryLabel: profile.categoryLabel,
    rating: profile.rating,
    reviewCount: profile.reviewCount,
    deliveryHours: profile.deliveryHours,
    price: profile.price,
    verified: profile.verified,
    urgentAvailable: profile.urgentAvailable,
  } : null;

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand/10 via-bg to-bg"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-16 bottom-0 size-60 rounded-full bg-accent/10 blur-3xl"
        />

        <Container className="relative py-8 sm:py-10">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Categories", href: "/categories" },
              { label: category.name, href: `/c/${category.slug}` },
              { label: profile.name, href: `/t/${profile.slug}` },
              { label: "Book" },
            ]}
          />

          <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="min-w-0">
              <Link
                href={`/t/${profile.slug}`}
                className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold text-muted transition hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <ArrowLeft className="size-3.5" aria-hidden />
                Back to {profile.firstName}&apos;s profile
              </Link>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">
                Book {profile.firstName}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                A personal video for your moment. Tell {profile.firstName} who it&apos;s for, add your brief and pick a
                delivery date — it takes about two minutes.
              </p>

              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
                <li className="inline-flex items-center gap-1.5">
                  <Lock className="size-3.5 text-brand" aria-hidden />
                  Secure PKR checkout
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5 text-brand" aria-hidden />
                  Delivered in {profile.deliveryHours}h
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <RefreshCw className="size-3.5 text-brand" aria-hidden />
                  One free revision
                </li>
                {profile.urgentAvailable && (
                  <li className="inline-flex items-center gap-1.5 text-gold">
                    <Zap className="size-3.5" aria-hidden />
                    1-hour delivery available
                  </li>
                )}
              </ul>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface/90 p-3.5 shadow-sm backdrop-blur">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2">
                <TalentPortrait
                  src={profile.avatarUrl}
                  alt={profile.name}
                  priority
                  sizes="64px"
                />
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-sm font-bold text-fg">
                  <span className="truncate">{profile.name}</span>
                  {profile.verified && (
                    <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified" />
                  )}
                </p>
                <p className="truncate text-xs text-muted">{profile.categoryLabel}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                  {isNewCreator(profile) ? (
                    <span className="inline-flex items-center rounded-full border border-brand/30 bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                      New
                    </span>
                  ) : (
                    <>
                      <Star className="size-3 fill-gold text-gold" aria-hidden />
                      <span className="font-semibold text-fg">{profile.rating.toFixed(1)}</span>
                      <span>({profile.reviewCount} reviews)</span>
                    </>
                  )}
                </p>
              </div>
              <div className="ml-2 shrink-0 border-l border-border pl-3 text-right">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">From</p>
                <p className="text-sm font-extrabold text-fg tabular-nums">{formatServicePrice(profile.price)}</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-8 sm:py-10">
        <Container>
          {talent ? (
            <Suspense fallback={<BookingFallback />}>
              <WalletAwareWizard talent={talent} services={profile.services} />
            </Suspense>
          ) : (
            <NotBookable profile={profile} />
          )}
        </Container>
      </section>
    </>
  );
}

/** Reads the visitor's wallet balance (per request), so it must render inside <Suspense>. */
async function WalletAwareWizard({ talent, services }: { talent: BookingTalent; services: TalentProfile["services"] }) {
  const [fees, walletBalance] = await Promise.all([getWalletFees(), getMyWalletBalance()]);
  return <BookingWizard talent={talent} services={services} fees={fees} walletBalance={walletBalance} />;
}

function BookingFallback() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading checkout…</span>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-5">
          <div className="h-9 animate-pulse rounded-lg bg-surface-2" />
          <div className="h-[30rem] animate-pulse rounded-2xl border border-border bg-surface" />
        </div>
        <div className="hidden h-96 animate-pulse rounded-2xl border border-border bg-surface lg:block" />
      </div>
    </div>
  );
}

function NotBookable({ profile }: { profile: TalentProfile }) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-6 text-center sm:p-8">
      <h2 className="text-xl font-extrabold tracking-tight text-fg">
        {profile.demo ? "This is a demo profile" : `${profile.firstName} isn't taking requests right now`}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {profile.demo
          ? "Demo stars show what HEYLO looks like, but they can't be booked. Browse real creators to place an order."
          : `${profile.firstName} has paused new requests. Check back soon, or find another creator.`}
      </p>
      <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
        <Link href="/browse" className={buttonClass("primary")}>
          Browse creators
        </Link>
        <Link href={`/t/${profile.slug}`} className={buttonClass("outline")}>
          Back to profile
        </Link>
      </div>
    </div>
  );
}
