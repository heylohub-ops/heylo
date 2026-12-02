import { Star } from "lucide-react";
import { PageTitle, Panel, StatTile, formatDate } from "@/components/shared/dashboard-ui";
import { ReplyForm } from "@/features/studio/components/reply-form";
import { getMyReviews, requireTalent } from "@/features/studio/queries";

export default async function StudioReviewsPage() {
  const talent = await requireTalent("/studio/reviews");
  const reviews = await getMyReviews(talent.id);

  return (
    <>
      <PageTitle title="Reviews" subtitle="What fans said about your videos. You can reply publicly." />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Average rating"
          value={talent.ratingCount ? talent.ratingAvg.toFixed(1) : "–"}
          note={talent.ratingCount ? `${talent.ratingCount} review${talent.ratingCount === 1 ? "" : "s"}` : "No reviews yet"}
        />
      </div>

      {reviews.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted">No reviews yet. Fans can review you after you deliver a video.</p>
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
