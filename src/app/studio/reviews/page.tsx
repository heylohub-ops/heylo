import { Star } from "lucide-react";
import { EmptyState, PageBanner, Panel, formatDate } from "@/components/shared/dashboard-ui";
import { ReplyForm } from "@/features/studio/components/reply-form";
import { MIN_RATING_ORDERS } from "@/features/catalogue/rating";
import { getMyReviews, requireTalent } from "@/features/studio/queries";

export default async function StudioReviewsPage() {
  const talent = await requireTalent("/studio/reviews");
  const reviews = await getMyReviews(talent.id);
  const hasPublicRating = talent.ratingCount >= MIN_RATING_ORDERS;

  return (
    <>
      <PageBanner title="Reviews" subtitle="What fans said about your videos. You can reply publicly." icon={Star} tone="amber" facts={[{ label: "Average", value: hasPublicRating ? talent.ratingAvg.toFixed(1) : "New" }, { label: "Reviews", value: talent.ratingCount }]} />

      {reviews.length > 0 && hasPublicRating && (
        <Panel title="Rating breakdown" className="mb-6">
          <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
            <div className="text-center sm:px-6">
              <p className="bg-gradient-to-br from-amber-400 to-orange-500 bg-clip-text text-5xl font-semibold text-transparent tabular-nums">{talent.ratingAvg.toFixed(1)}</p>
              <p className="mt-1 text-xs text-muted">out of 5</p>
            </div>
            <ul className="grid gap-1.5">
              {[5, 4, 3, 2, 1].map((n) => {
                const c = reviews.filter((r) => r.rating === n).length;
                return (
                  <li key={n} className="flex items-center gap-3 text-xs">
                    <span className="flex w-8 items-center gap-0.5 tabular-nums text-muted">
                      {n} <Star className="size-3 fill-gold text-gold" aria-hidden />
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                      <span className="block h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-[width] duration-700" style={{ width: `${(c / reviews.length) * 100}%` }} />
                    </span>
                    <span className="w-6 text-right tabular-nums text-muted">{c}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Panel>
      )}

      {reviews.length === 0 ? (
        <Panel>
          <EmptyState title="No reviews yet">Fans can review you after you deliver a video.</EmptyState>
        </Panel>
      ) : (
        <ul className="grid gap-4">
          {reviews.map((r) => (
            <li key={r.id}>
              <Panel>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex" role="img" aria-label={`${r.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={i < r.rating ? "size-4 fill-gold text-gold" : "size-4 text-border"} aria-hidden />
                    ))}
                  </span>
                  <span className="text-sm font-semibold text-fg">{r.reviewer}</span>
                  {r.occasion && <span className="text-xs text-muted">{r.occasion}</span>}
                  <span className="ml-auto text-xs text-muted">{formatDate(r.createdAt)}</span>
                </div>
                {r.body && <p className="mt-3 whitespace-pre-wrap text-sm text-fg">{r.body}</p>}
                {r.reply && (
                  <div className="mt-3 rounded-md bg-surface-2 p-3">
                    <p className="text-xs font-semibold text-muted">Your reply{r.repliedAt && ` · ${formatDate(r.repliedAt)}`}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-fg">{r.reply}</p>
                  </div>
                )}
                <div className="mt-3">
                  <ReplyForm reviewId={r.id} existing={r.reply} />
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
