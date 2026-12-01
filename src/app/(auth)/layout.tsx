import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { focusRing } from "@/components/ui/button";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 right-[-10%] h-[520px] w-[720px] max-w-none rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,0.16),transparent)] blur-2xl" />
        <div className="absolute -left-40 bottom-0 h-[420px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(59,130,246,0.10),transparent)] blur-2xl" />
      </div>

      <header>
        <Container className="flex h-16 items-center justify-between">
          <Logo className={focusRing} />
          <ThemeToggle className="size-9" />
        </Container>
      </header>

      <main className="flex flex-1 justify-center px-4 pb-16 pt-4 sm:items-center sm:pt-0">{children}</main>
    </div>
  );
}
