import { BadgeCheck, ExternalLink, Sparkles } from "lucide-react";
import { formatPKR } from "@/lib/utils";
import type { AdminTalent } from "../queries";
import { StatusBadge, formatDate } from "./admin-ui";
import { CreatorControlsForm } from "./creator-controls-form";
import { TalentDecisionButtons } from "./talent-decision-buttons";

/** One creator application/profile with details, admin controls, and approve/reject/suspend actions. */
export function CreatorApplicationCard({ talent: t }: { talent: AdminTalent }) {
  return (
    <article className="grid gap-4 p-4 sm:p-5">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-fg">{t.displayName}</h3>
            <StatusBadge status={t.status} />
            {t.isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
                <BadgeCheck className="size-3" aria-hidden /> Verified
              </span>
            )}
            {t.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                <Sparkles className="size-3" aria-hidden /> Featured
              </span>
            )}
            {t.status === "approved" && (
              <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs text-muted">
                {t.acceptingRequests ? "Active" : "Offline"}
              </span>
            )}
          </div>
          {t.headline && <p className="mt-0.5 text-sm text-muted">{t.headline}</p>}

          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Category">{t.category ?? "Not set"}</Detail>
            <Detail label="Applied">{formatDate(t.createdAt)}</Detail>
            <Detail label="Profile views">{t.profileViews.toLocaleString("en-PK")}</Detail>
            <Detail label="Bookings">{t.bookingsCount.toLocaleString("en-PK")}</Detail>
            <Detail label="Posts shared">{t.postsShared.toLocaleString("en-PK")}</Detail>
            <Detail label="Earnings">{formatPKR(t.earningsPkr)}</Detail>
            <Detail label="Account name">{t.fullName ?? "Not set"}</Detail>
            <Detail label="Email">
              {t.email ? (
                <a href={`mailto:${t.email}`} className="break-all text-brand hover:underline">
                  {t.email}
                </a>
              ) : (
                "Not set"
              )}
            </Detail>
            <Detail label="Social profile">
              {t.socialUrl ? (
                <a
                  href={t.socialUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1 break-all font-medium text-brand hover:underline"
                >
                  {prettyUrl(t.socialUrl)} <ExternalLink className="size-3 shrink-0" aria-hidden />
                </a>
              ) : (
                "Not given"
              )}
            </Detail>
            <Detail label="Profile URL">
              <span className="font-mono text-xs">/t/{t.slug}</span>
            </Detail>
            {t.feePctOverride !== null && <Detail label="Commission override">{t.feePctOverride}%</Detail>}
          </dl>
        </div>

        <TalentDecisionButtons talentId={t.id} status={t.status} />
      </div>

      {t.status === "approved" && <CreatorControlsForm talent={t} />}
    </article>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-fg">{children}</dd>
    </div>
  );
}

function prettyUrl(url: string) {
  try {
    const u = new URL(url);
    return (u.hostname.replace(/^www\./, "") + u.pathname).replace(/\/$/, "");
  } catch {
    return url;
  }
}
