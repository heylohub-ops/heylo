import { Hero } from "@/components/landing/hero";
import { CategoryBar } from "@/components/landing/category-bar";
import { TopTen } from "@/components/landing/top-ten";
import { UrgentBanner } from "@/components/landing/urgent-banner";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Reviews } from "@/components/landing/reviews";
import { Occasions } from "@/components/landing/occasions";
import { TalentCta } from "@/components/landing/talent-cta";

// Section order follows the notebook wireframe (Material/1.jpeg).
export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryBar />
      <TopTen />
      <Occasions />
      <UrgentBanner />
      <HowItWorks />
      <Reviews />
      <TalentCta />
    </>
  );
}
