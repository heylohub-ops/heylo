import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Megaphone, Sparkles, Star, Users } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { Panel } from "@/components/shared/dashboard-ui";
import { buttonClass } from "@/components/ui/button";
import { getCurrentUser } from "@/features/auth/queries";
import { getPublicCategories } from "@/features/catalogue/queries";
import { RecommendCreatorForm } from "@/features/recommendations/components/recommend-form";

export const metadata: Metadata = {
  title: "Recommend a creator | HEYLO",
  description: "Tell us which actors, creators, singers, athletes or hosts you want to see on HEYLO next.",
};

type RecommendSearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function RecommendPage({ searchParams }: { searchParams: RecommendSearchParams }) {
  return (
    <Suspense fallback={<RecommendSkeleton />}>
      <RecommendContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RecommendContent({ searchParams }: { searchParams: RecommendSearchParams }) {
  const [params, user, categoryProfiles] = await Promise.all([
    searchParams,
    getCurrentUser(),
    getPublicCategories(),
  ]);
  const categories = categoryProfiles.map((c) => ({ slug: c.slug, name: c.name }));
  const initialName = one(params.name);

  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60 bg-surface-2/40">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-20 size-72 rounded-full bg-brand/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 bottom-0 size-64 rounded-full bg-accent/10 blur-3xl"
        />

        <Container className="relative py-8 sm:py-12">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Recommend a creator" }]} />

          <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted">
                <Megaphone className="size-3.5 text-brand" aria-hidden />
                Community wishlist
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-5xl">
                Recommend a <span className="text-gradient">HEYLO star.</span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Can&apos;t find someone you&apos;d love to book? Nominate actors, creators, singers, cricketers or hosts
                and our talent team will reach out to invite them.
              </p>
            </div>

            <Link href="/browse" className={buttonClass("outline", "shrink-0")}>
              Browse current stars
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </Container>
      </section>

      <section className="py-8 sm:py-12">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
            <Panel title="Who should join HEYLO next?" action={<Sparkles className="size-4 text-brand" aria-hidden />}>
              <RecommendCreatorForm
                categories={categories}
                initialCreatorName={initialName}
                defaultName={user?.fullName ?? ""}
                defaultEmail={user?.email ?? ""}
              />
            </Panel>

            <aside className="grid gap-5">
              <Panel title="How fan requests work">
                <ul className="space-y-3 text-sm text-muted">
                  <li className="flex gap-2.5">
                    <Users className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                    <span>Popular nominations go straight to the top of our creator outreach list.</span>
                  </li>
                  <li className="flex gap-2.5">
                    <Star className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                    <span>Sharing their Instagram, TikTok or YouTube handle helps us verify the right person.</span>
                  </li>
                  <li className="flex gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                    <span>Leave your email if you want a heads-up when they launch on HEYLO.</span>
                  </li>
                </ul>
              </Panel>

              <Panel title="Are you a creator yourself?">
                <p className="text-sm text-muted">
                  Apply directly to join HEYLO and start recording personalised videos for your fans.
                </p>
                <Link href="/join" className={buttonClass("outline", "mt-4 w-full")}>
                  Apply as a creator
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Panel>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}

function RecommendSkeleton() {
  return (
    <Container className="py-10">
      <div className="h-9 w-64 animate-pulse rounded-md bg-surface-2" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      </div>
    </Container>
  );
}
