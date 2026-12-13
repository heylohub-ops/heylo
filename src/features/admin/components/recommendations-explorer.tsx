"use client";

import { useActionState, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Button, focusRing } from "@/components/ui/button";
import { FormAlert, inputClass } from "@/components/ui/field";
import { updateRecommendationStatus } from "@/features/admin/actions";
import { Panel, formatDate } from "@/features/admin/components/admin-ui";
import type { AdminRecommendation } from "@/features/admin/queries";
import { cn } from "@/lib/utils";

type RecFilter = "all" | AdminRecommendation["status"];

const FILTERS: RecFilter[] = ["all", "new", "reviewing", "invited", "joined", "dismissed"];

const LABEL: Record<RecFilter, string> = {
  all: "All",
  new: "New",
  reviewing: "Reviewing",
  invited: "Invited",
  joined: "Joined",
  dismissed: "Dismissed",
};

const BADGE_STYLE: Record<AdminRecommendation["status"], string> = {
  new: "border-brand/40 bg-brand-soft text-brand",
  reviewing: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  invited: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  joined: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  dismissed: "border-border bg-surface-2 text-muted",
};

export function AdminRecommendationsExplorer({
  recommendations,
}: {
  recommendations: AdminRecommendation[];
}) {
  const [filter, setFilter] = useState<RecFilter>("all");
  const [q, setQ] = useState("");

  const { visible, counts } = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const searched = needle
      ? recommendations.filter((r) =>
          [r.creatorName, r.categorySlug, r.socialHandle, r.reason, r.recommenderName, r.recommenderEmail]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(needle)),
        )
      : recommendations;

    const c: Record<RecFilter, number> = { all: 0, new: 0, reviewing: 0, invited: 0, joined: 0, dismissed: 0 };
    for (const item of searched) {
      c.all += 1;
      c[item.status] += 1;
    }

    return {
      visible: filter === "all" ? searched : searched.filter((r) => r.status === filter),
      counts: c,
    };
  }, [recommendations, q, filter]);

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="rec-q" className="sr-only">
          Search recommendations
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="rec-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search creator name, handle or fan email"
            className={cn(inputClass, "pl-9 pr-9")}
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter recommendations by status">
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition sm:text-sm",
                active ? "border-brand bg-brand-soft font-semibold text-fg" : "border-border text-muted hover:text-fg",
                focusRing,
              )}
            >
              {LABEL[f]} <span className="tabular-nums text-muted">{counts[f]}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted">No creator recommendations match this view.</p>
        </Panel>
      ) : (
        <ul className="grid gap-4">
          {visible.map((rec) => (
            <li key={rec.id}>
              <RecommendationRow rec={rec} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function RecommendationRow({ rec }: { rec: AdminRecommendation }) {
  const [state, formAction, pending] = useActionState(updateRecommendationStatus, undefined);
  const socialIsUrl = Boolean(rec.socialHandle && /^https?:\/\//i.test(rec.socialHandle));

  return (
    <Panel className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-bold text-fg">{rec.creatorName}</h2>
        {rec.categorySlug && (
          <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs capitalize text-muted">
            {rec.categorySlug}
          </span>
        )}
        <span className={cn("rounded-full border px-2 py-0.5 text-xs font-medium", BADGE_STYLE[rec.status])}>
          {LABEL[rec.status]}
        </span>
        <span className="ml-auto text-xs text-muted">{formatDate(rec.createdAt)}</span>
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted">Social profile / handle</p>
          {rec.socialHandle ? (
            socialIsUrl ? (
              <a
                href={rec.socialHandle}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand hover:underline"
              >
                {rec.socialHandle}
              </a>
            ) : (
              <p className="font-medium text-fg">{rec.socialHandle}</p>
            )
          ) : (
            <p className="text-muted">—</p>
          )}
        </div>

        <div>
          <p className="text-xs text-muted">Recommended by</p>
          <p className="font-medium text-fg">
            {rec.recommenderName || "Anonymous fan"}
            {rec.recommenderEmail ? <span className="text-muted"> · {rec.recommenderEmail}</span> : null}
          </p>
        </div>
      </div>

      {rec.reason && (
        <p className="rounded-lg bg-surface-2 px-3.5 py-2.5 text-sm text-fg">{rec.reason}</p>
      )}

      <form action={formAction} className="grid gap-3 border-t border-border pt-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-center">
        <input type="hidden" name="recommendationId" value={rec.id} />
        <select name="status" defaultValue={rec.status} aria-label="Recommendation status" className={inputClass}>
          <option value="new">New</option>
          <option value="reviewing">Reviewing</option>
          <option value="invited">Invited</option>
          <option value="joined">Joined</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <input
          name="adminNotes"
          type="text"
          defaultValue={rec.adminNotes ?? ""}
          placeholder="Internal outreach note (optional)"
          className={inputClass}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </form>

      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
    </Panel>
  );
}
