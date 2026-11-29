import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/shared/container";

const avatar = (n: number) => `https://i.pravatar.cc/600?img=${n}`;

const categories = [
  { label: "Actors", href: "/c/actors", image: avatar(12) },
  { label: "Creators", href: "/c/creators", image: avatar(45) },
  { label: "Singers", href: "/c/singers", image: avatar(33) },
  { label: "Sports Stars", href: "/c/sports", image: avatar(60) },
  { label: "Gamers", href: "/c/gamers", image: avatar(11) },
  { label: "Financial Gurus", href: "/c/financial-gurus", image: avatar(15) },
  { label: "Comedians", href: "/c/comedians", image: avatar(59) },
  { label: "Hosts", href: "/c/hosts", image: avatar(44) },
];

const linkClass =
  "group flex w-fit flex-col items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";
const thumbClass =
  "relative size-24 overflow-hidden rounded-full border border-border bg-surface-2 transition group-hover:ring-2 group-hover:ring-brand group-hover:ring-offset-2 group-hover:ring-offset-bg sm:size-28";

export function CategoryBar() {
  return (
    <section aria-labelledby="category-title" className="py-12 sm:py-16">
      <Container>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Browse</p>
        <h2 id="category-title" className="mt-2 text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
          Explore stars by category
        </h2>

        <ul className="no-scrollbar -mx-4 mt-8 flex gap-5 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {categories.map(({ label, href, image: src }, i) => (
            <li key={label} className="shrink-0">
              <Link href={href} className={linkClass}>
                <div className={thumbClass}>
                  <Image
                    src={src}
                    alt=""
                    fill
                    priority={i === 0}
                    loading={i === 0 ? "eager" : undefined}
                    sizes="(max-width: 640px) 96px, 112px"
                    className="object-cover"
                  />
                </div>
                <span className="max-w-28 truncate text-center text-xs font-medium text-fg group-hover:text-brand sm:text-sm">
                  {label}
                </span>
              </Link>
            </li>
          ))}

          <li className="shrink-0">
            <Link href="/browse" className={linkClass}>
              <div className="grid size-24 place-items-center rounded-full border border-border bg-surface-2 transition group-hover:ring-2 group-hover:ring-brand group-hover:ring-offset-2 group-hover:ring-offset-bg sm:size-28">
                <ArrowRight className="size-5 text-brand" aria-hidden />
              </div>
              <span className="max-w-28 truncate text-center text-xs font-medium text-fg group-hover:text-brand sm:text-sm">
                View all
              </span>
            </Link>
          </li>
        </ul>
      </Container>
    </section>
  );
}
