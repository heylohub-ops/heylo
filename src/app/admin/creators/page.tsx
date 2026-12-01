import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PageTitle, Panel, STATUS_LABEL, StatusBadge, formatDate } from "@/features/admin/components/admin-ui";
import { TalentDecisionButtons } from "@/features/admin/components/talent-decision-buttons";
import { getTalentCounts, getTalents, type TalentStatus } from "@/features/admin/queries";

const TABS: (TalentStatus | "all")[] = ["pending_review", "approved", "rejected", "suspended", "all"];

export default async function AdminCreatorsPage({ searchParams }: PageProps<"/admin/creators">) {
  const { status: raw } = await searchParams;
  const status = TABS.find((t) => t === raw) ?? "pending_review";
  const [talents, counts] = await Promise.all([getTalents(status), getTalentCounts()]);
  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageTitle title="Creators" subtitle="Review applications, and approve or suspend creators." />

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {TABS.map((tab) => {
          const active = tab === status;
          return (
            <Link
              key={tab}
              role="tab"
              aria-selected={active}
              href={tab === "pending_review" ? "/admin/creators" : `/admin/creators?status=${tab}`}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition",
                active ? "border-brand bg-brand-soft font-semibold text-fg" : "border-border text-muted hover:text-fg",
                focusRing,
              )}
            >
              {tab === "all" ? "All" : STATUS_LABEL[tab]}{" "}
              <span className="tabular-nums text-muted">{tab === "all" ? allCount : counts[tab]}</span>
            </Link>
          );
        })}
      </div>

      <Panel className="p-0">
        {talents.length === 0 ? (
          <p className="p-6 text-sm text-muted">Nothing here yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {talents.map((t) => (
              <li key={t.id} className="grid gap-3 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-fg">{t.displayName}</p>
                    <StatusBadge status={t.status} />
                    {t.category && <span className="text-xs text-muted">{t.category}</span>}
                  </div>
                  {t.headline && <p className="mt-0.5 text-sm text-muted">{t.headline}</p>}
                  <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                    <div>
                      <dt className="sr-only">Account</dt>
                      <dd>
                        {t.fullName ?? "No name"} · {t.email ?? "no email"}
                      </dd>
                    </div>
                    <div>
                      <dt className="sr-only">Applied</dt>
                      <dd>Applied {formatDate(t.createdAt)}</dd>
                    </div>
                    {t.socialUrl && (
                      <div>
                        <dt className="sr-only">Social profile</dt>
                        <dd>
                          <a
                            href={t.socialUrl}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                          >
                            {prettyUrl(t.socialUrl)} <ExternalLink className="size-3" aria-hidden />
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
                <TalentDecisionButtons talentId={t.id} status={t.status} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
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
