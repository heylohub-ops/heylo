import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { AccountNav } from "@/features/auth/components/account-nav";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Navbar account={<AccountNav variant="desktop" />} mobileAccount={<AccountNav variant="mobile" />} />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer />
    </>
  );
}
