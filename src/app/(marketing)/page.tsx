import { Hero } from "@/components/landing/hero";
import { CategoryBar } from "@/components/landing/category-bar";
import { SpotlightStars } from "@/components/landing/spotlight-stars";
import { UrgentBanner } from "@/components/landing/urgent-banner";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Reviews } from "@/components/landing/reviews";
import { Occasions } from "@/components/landing/occasions";
import { TalentCta } from "@/components/landing/talent-cta";

// Landing sections are composed here so the order is easy to scan.
export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryBar />
      <SpotlightStars />
      <Occasions />
      <UrgentBanner />
      <HowItWorks />
      <Reviews />
      <TalentCta />
    </>
  );
}
