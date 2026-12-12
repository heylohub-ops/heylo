import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { PageBanner } from "@/components/shared/dashboard-ui";
import { SavedStars } from "@/features/catalogue/components/saved-stars";
import { getMyFavoriteTalents } from "@/features/favorites/queries";

export const metadata: Metadata = {
  title: "Your favourites | HEYLO",
  description: "The stars you've saved for the right moment, all in one place.",
  robots: { index: false, follow: false },
};

export default async function FavouritesPage() {
  const saved = await getMyFavoriteTalents();

  return (
    <>
      <PageBanner
        title="Favourites"
        subtitle="Creators you've saved for the right moment. Tap the heart on any creator to add them here."
        icon={Heart}
        tone="rose"
        facts={[{ label: "Saved", value: saved.length }]}
      />
      <SavedStars initial={saved} />
    </>
  );
}
