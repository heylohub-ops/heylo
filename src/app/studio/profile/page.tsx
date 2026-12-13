import { UserRound } from "lucide-react";
import { PageBanner, Panel } from "@/components/shared/dashboard-ui";
import { getActiveCategories } from "@/features/auth/queries";
import { ProfileForm } from "@/features/studio/components/profile-form";
import { SamplesManager } from "@/features/studio/components/samples-manager";
import { getMySamples, requireTalent } from "@/features/studio/queries";
import { MIN_RATING_ORDERS } from "@/features/catalogue/rating";

export default async function StudioProfilePage() {
  const talent = await requireTalent("/studio/profile");
  const [categories, samples] = await Promise.all([getActiveCategories(), getMySamples(talent.id)]);
  return (
    <>
      <PageBanner title="Profile" subtitle="This is what fans see on your public page." icon={UserRound} tone="sky" facts={[{ label: "Samples", value: samples.length }, { label: "Rating", value: talent.ratingCount >= MIN_RATING_ORDERS ? talent.ratingAvg.toFixed(1) : "New" }]} />
      <div className="grid max-w-2xl gap-6">
        <Panel>
          <ProfileForm talent={talent} categories={categories} />
        </Panel>
        <Panel title="Sample videos">
          <SamplesManager samples={samples} />
        </Panel>
      </div>
    </>
  );
}
