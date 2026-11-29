import { cn } from "@/lib/utils";

/** Clean marketplace heading: eyebrow, bold title, optional subtitle and action. */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  className,
  action,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4 md:mb-10",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn(align === "center" && "max-w-2xl")}>
        {eyebrow && (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-brand">{eyebrow}</p>
        )}
        <h2 className="text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">{title}</h2>
        {subtitle && <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
