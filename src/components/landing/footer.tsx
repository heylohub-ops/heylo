import Link from "next/link";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";

// lucide-react v1 ships no brand icons, so these are minimal inline marks in the same stroke style.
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

function YoutubeIcon({ className }: IconProps) {
  return (
    <svg {...strokeProps} className={className}>
      <path d="M2.5 17a24 24 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24 24 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </svg>
  );
}

function FacebookIcon({ className }: IconProps) {
  return (
    <svg {...strokeProps} className={className}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

const columns = [
  {
    title: "Explore",
    links: [
      { label: "Browse stars", href: "/browse" },
      { label: "Categories", href: "/browse#categories" },
      { label: "Instant videos", href: "/browse?instant=1" },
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
  { label: "HEYLO on Instagram", href: "https://instagram.com", Icon: InstagramIcon },
  { label: "HEYLO on YouTube", href: "https://youtube.com", Icon: YoutubeIcon },
  { label: "HEYLO on Facebook", href: "https://facebook.com", Icon: FacebookIcon },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-soft focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function Footer() {
  return (
    <footer className="border-t border-border bg-bg">
      <Container className="py-12 sm:py-16">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted">
              Your favorite stars. Your personal moments.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:contents">
            {columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-fg">
                  {col.title}
                </h2>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className={`rounded-sm text-sm text-muted transition hover:text-fg ${focusRing}`}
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

        <div className="mt-12 flex flex-col-reverse gap-6 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">© 2026 HEYLO. Made for moments. Made in Pakistan.</p>
          <ul className="flex items-center gap-2">
            {socials.map(({ label, href, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className={`grid size-9 place-items-center rounded-full border border-border text-muted transition hover:border-brand/50 hover:text-fg ${focusRing}`}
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
