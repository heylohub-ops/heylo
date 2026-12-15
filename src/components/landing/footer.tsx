import Link from "next/link";
import { Mail } from "lucide-react";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { legalConfig } from "@/config/legal";

type IconProps = { className?: string };

const strokeProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function InstagramIcon({ className }: IconProps) {
  return (
    <svg {...strokeProps} className={className}>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
    </svg>
  );
}

function MailIcon({ className }: IconProps) {
  return <Mail className={className} aria-hidden />;
}

function TiktokIcon({ className }: IconProps) {
  return (
    <svg {...strokeProps} className={className}>
      <path d="M14 3v11a4 4 0 1 1-4-4c.4 0 .8 0 1.2.2" />
      <path d="M14 3c.6 3.2 3 5.2 6 5.2" />
    </svg>
  );
}

function XIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const columns = [
  {
    title: "Explore",
    links: [
      { label: "Browse stars", href: "/browse" },
      { label: "Categories", href: "/categories" },
      { label: "Your favourites", href: "/account/favourites" },
      { label: "Instant videos", href: "/browse?instant=1" },
      { label: "Recommend a star", href: "/recommend" },
    ],
  },
  {
    title: "HEYLO",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Become a star", href: "/join" },
      { label: "For business", href: "/business" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help & support", href: "/help" },
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
      { label: "Refund policy", href: "/refunds" },
    ],
  },
];

const socials = [
  { label: "HEYLO on Instagram", href: "https://www.instagram.com/heylohub?jplx=Z2Vva3Nva2VscWwy", Icon: InstagramIcon, external: true },
  { label: "HEYLO on TikTok", href: "https://www.tiktok.com/@heylolohub.com?_r=1", Icon: TiktokIcon, external: true },
  { label: "HEYLO on X", href: "https://x.com/heylohub", Icon: XIcon, external: true },
  {
    label: `Email HEYLO support (${legalConfig.supportEmail})`,
    href: `mailto:${legalConfig.supportEmail}`,
    Icon: MailIcon,
    external: false,
  },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface-2/60">
      <Container className="py-9 sm:py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted">Your favorite stars, Your personal moments.</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:contents">
            {columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-sm font-bold text-fg">{col.title}</h2>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className={`rounded-md text-sm text-muted transition hover:text-brand ${focusRing}`}
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col-reverse gap-6 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">© 2026 HEYLO. Made for moments.</p>
          <ul className="flex items-center gap-2">
            {socials.map(({ label, href, Icon, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  aria-label={label}
                  title={label}
                  className={`grid size-9 place-items-center rounded-md border border-border bg-surface text-muted transition hover:border-brand hover:text-brand ${focusRing}`}
                >
                  <Icon className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
