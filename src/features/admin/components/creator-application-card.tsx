import { ExternalLink } from "lucide-react";
import type { AdminTalent } from "../queries";
import { StatusBadge, formatDate } from "./admin-ui";
import { TalentDecisionButtons } from "./talent-decision-buttons";

/** One creator application with everything the admin needs to decide, plus the decision buttons. */
export function CreatorApplicationCard({ talent: t }: { talent: AdminTalent }) {
  return (
    <article className="grid gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold text-fg">{t.displayName}</h3>
          <StatusBadge status={t.status} />
        </div>
        {t.headline && <p className="mt-0.5 text-sm text-muted">{t.headline}</p>}

        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <Detail label="Category">{t.category ?? "Not set"}</Detail>
          <Detail label="Applied">{formatDate(t.createdAt)}</Detail>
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
        </dl>
      </div>

      <TalentDecisionButtons talentId={t.id} status={t.status} />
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
