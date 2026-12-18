import type { Metadata } from "next";
import { Megaphone } from "lucide-react";
import { PageBanner } from "@/components/shared/dashboard-ui";
import { PromoteStudio } from "@/features/studio/components/promote-studio";
import { requireTalent } from "@/features/studio/queries";

export const metadata: Metadata = { title: "Promote | HEYLO Studio" };

export default async function StudioPromotePage() {
  const talent = await requireTalent("/studio/promote");
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

  return (
    <>
      <PageBanner
        title="Promote"
        subtitle="Turn your profile into a ready-to-share social post. Pick a look, tune the caption, then post it to grow your audience on HEYLO."
        icon={Megaphone}
        tone="rose"
        facts={[
          { label: "Image", value: "1080 × 1350" },
          { label: "Captions", value: 3 },
          { label: "Your photo", value: "Included" },
        ]}
      />
      <PromoteStudio
        talent={{
          displayName: talent.displayName,
          headline: talent.headline,
          slug: talent.slug,
          avatarUrl: talent.avatarUrl,
          ratingAvg: talent.ratingAvg,
          ratingCount: talent.ratingCount,
        }}
        origin={origin}
      />
    </>
  );
}
