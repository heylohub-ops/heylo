import { getCatalogueTalents } from "@/features/catalogue/queries";
import { TopTenCarousel } from "./top-ten-carousel";

export async function TopTen() {
  const talents = await getCatalogueTalents();
  return <TopTenCarousel talents={talents} />;
}
