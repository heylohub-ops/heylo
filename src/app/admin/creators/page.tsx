import Link from "next/link";
import { focusRing } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PageTitle, Panel, STATUS_LABEL } from "@/features/admin/components/admin-ui";
import { CreatorApplicationCard } from "@/features/admin/components/creator-application-card";
import { getTalentCounts, getTalents, type TalentStatus } from "@/features/admin/queries";

const TABS: (TalentStatus | "all")[] = ["pending_review", "approved", "rejected", "suspended", "all"];

const EMPTY: Record<TalentStatus | "all", string> = {
  pending_review: "No applications waiting. New ones appear here when someone applies via “Join as a star”.",
  approved: "No approved creators yet.",
  rejected: "No rejected applications.",
  suspended: "No suspended creators.",
  draft: "No drafts.",
  all: "No creator applications yet. They appear here when someone applies via “Join as a star”.",
};

export default async function AdminCreatorsPage({ searchParams }: PageProps<"/admin/creators">) {
  const { status: raw } = await searchParams;
  const status = TABS.find((t) => t === raw) ?? "pending_review";
  const [talents, counts] = await Promise.all([getTalents(status), getTalentCounts()]);
  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageTitle title="Creators" subtitle="Review applications, and approve, reject or suspend creators." />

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
          <p className="p-6 text-sm text-muted">{EMPTY[status]}</p>
        ) : (
          <ul className="divide-y divide-border">
            {talents.map((t) => (
              <li key={t.id}>
                <CreatorApplicationCard talent={t} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
