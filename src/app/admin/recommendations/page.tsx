import { AdminRecommendationsExplorer } from "@/features/admin/components/recommendations-explorer";
import { PageTitle, Panel } from "@/features/admin/components/admin-ui";
import { getAdminRecommendations } from "@/features/admin/queries";

export default async function AdminRecommendationsPage() {
  const { recommendations, missingTable } = await getAdminRecommendations();

  return (
    <>
      <PageTitle
        title="Creator recommendations"
        subtitle="Celebrities and creators requested by fans across HEYLO."
      />

      {missingTable && (
        <Panel className="mb-4 border-amber-500/40 bg-amber-500/10">
          <p className="text-sm text-fg">
            Run <code className="font-mono text-xs">supabase/migrations/20261210000000_creator_recommendations.sql</code>{" "}
            in Supabase to store guest &amp; fan nominations directly in this queue.
          </p>
        </Panel>
      )}

      <AdminRecommendationsExplorer recommendations={recommendations} />
    </>
  );
}
