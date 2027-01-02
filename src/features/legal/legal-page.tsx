import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Container } from "@/components/shared/container";
import { focusRing } from "@/components/ui/button";
import { legalConfig, legalLinks } from "@/config/legal";
import { cn } from "@/lib/utils";

export type LegalSection = {
  /** Anchor id, also used by the table of contents. */
  id: string;
  title: string;
  content: React.ReactNode;
};

/**
 * Shared layout for /terms, /privacy and /refunds: plain document header,
 * table of contents and readable long-form prose.
 */
export function LegalPage({
  title,
  description,
  href,
  sections,
}: {
  title: string;
  description: string;
  href: string;
  sections: LegalSection[];
}) {
  const related = legalLinks.filter((link) => link.href !== href);

  return (
    <>
      <section className="border-b border-border/60 bg-surface-2/30">
        <Container className="py-8 sm:py-12">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: title }]} />

          <div className="mt-5 max-w-3xl">
            <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">{title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{description}</p>
            <p className="mt-4 text-xs text-muted">
              Last updated {legalConfig.lastUpdated} · Questions:{" "}
              <a
                href={`mailto:${legalConfig.supportEmail}`}
                className={cn("font-medium text-fg underline underline-offset-2 hover:text-brand", focusRing)}
              >
                {legalConfig.supportEmail}
              </a>
            </p>
          </div>
        </Container>
      </section>

      <section className="py-9 sm:py-12">
        <Container>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
            <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              <nav
                aria-label="On this page"
                className="hidden rounded-xl border border-border bg-surface p-5 lg:block"
              >
                <p className="text-xs font-semibold text-fg">Contents</p>
                <TableOfContents sections={sections} />
              </nav>

              <details className="group rounded-xl border border-border bg-surface lg:hidden">
                <summary
                  className={cn(
                    "flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-4 text-sm font-semibold text-fg [&::-webkit-details-marker]:hidden",
                    focusRing,
                  )}
                >
                  Contents
                  <ChevronDown className="size-4 text-muted transition group-open:rotate-180" aria-hidden />
                </summary>
                <nav aria-label="On this page" className="border-t border-border px-5 py-4">
                  <TableOfContents sections={sections} />
                </nav>
              </details>

              <div className="mt-4 rounded-xl border border-border bg-surface-2/60 p-5">
                <p className="text-sm font-bold text-fg">Need help?</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  If you have questions about this policy or your account, email our support team.
                </p>
                <a
                  href={`mailto:${legalConfig.supportEmail}`}
                  className={cn(
                    "mt-3 inline-flex items-center gap-1 rounded-md text-xs font-semibold text-brand transition hover:text-brand-strong",
                    focusRing,
                  )}
                >
                  {legalConfig.supportEmail}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              </div>
            </aside>

            <div className="min-w-0">
              <article className="legal-prose max-w-3xl">
                {sections.map((section, index) => (
                  <section key={section.id} id={section.id} className="scroll-mt-28">
                    <h2>
                      {index + 1}. {section.title}
                    </h2>
                    {section.content}
                  </section>
                ))}
              </article>

              <div className="mt-10 max-w-3xl rounded-xl border border-border bg-surface p-5 sm:p-6">
                <h2 className="text-sm font-bold text-fg">Other policies</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {related.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className={cn(
                          "group flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-2/50 p-4 transition hover:border-brand/50 hover:bg-surface-2",
                          focusRing,
                        )}
                      >
                        <span>
                          <span className="block text-sm font-semibold text-fg transition group-hover:text-brand">
                            {link.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted">{link.blurb}</span>
                        </span>
                        <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted transition group-hover:text-brand" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-6 max-w-3xl text-xs leading-relaxed text-muted">
                {legalConfig.legalName} · {legalConfig.country} · Last updated {legalConfig.lastUpdated}
              </p>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

function TableOfContents({ sections }: { sections: LegalSection[] }) {
  return (
    <ol className="mt-3 space-y-1">
      {sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className={cn(
              "group flex gap-2 rounded-md py-1 text-xs leading-relaxed text-muted transition hover:text-brand",
              focusRing,
            )}
          >
            <span className="w-4 shrink-0 text-right font-medium tabular-nums text-muted/70 transition group-hover:text-brand">
              {index + 1}.
            </span>
            <span>{section.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}
