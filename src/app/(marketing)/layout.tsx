import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { AccountNav } from "@/features/auth/components/account-nav";
import { FavoritesProvider } from "@/features/favorites/components/favorites-provider";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <FavoritesProvider>
      <Navbar account={<AccountNav variant="desktop" />} mobileAccount={<AccountNav variant="mobile" />} />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer />
    </FavoritesProvider>
  );
}
