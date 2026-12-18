import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/shared/container";
import { getPublicCategories } from "@/features/catalogue/queries";

const linkClass =
  "group flex w-fit flex-col items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg";
const thumbClass =
  "relative size-24 overflow-hidden rounded-full border border-border bg-surface-2 transition group-hover:ring-2 group-hover:ring-brand group-hover:ring-offset-2 group-hover:ring-offset-bg sm:size-28";

export async function CategoryBar() {
  const categoryProfiles = await getPublicCategories();
  return (
    <section aria-labelledby="category-title" className="py-8 sm:py-10">
      <Container>
        <h2 id="category-title" className="text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
          Find your kind of star
        </h2>

        <ul className="no-scrollbar -mx-4 mt-5 flex gap-5 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {categoryProfiles.map(({ slug, name, image: src }, i) => (
            <li key={slug} className="shrink-0">
              <Link href={`/c/${slug}`} className={linkClass}>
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
                  {name}
                </span>
              </Link>
            </li>
          ))}

          <li className="shrink-0">
            <Link href="/categories" className={linkClass}>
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
