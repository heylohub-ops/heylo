import { PageTitle, Panel } from "@/components/shared/dashboard-ui";
import { getActiveCategories } from "@/features/auth/queries";
import { ProfileForm } from "@/features/studio/components/profile-form";
import { requireTalent } from "@/features/studio/queries";

export default async function StudioProfilePage() {
  const [talent, categories] = await Promise.all([requireTalent("/studio/profile"), getActiveCategories()]);
  return (
    <>
      <PageTitle title="Profile" subtitle="This is what fans see on your public page." />
      <Panel className="max-w-2xl">
        <ProfileForm talent={talent} categories={categories} />
      </Panel>
    </>
  );
}
