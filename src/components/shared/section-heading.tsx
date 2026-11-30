import { cn } from "@/lib/utils";

/** Heading + optional subtitle, used by every landing section. */
export function SectionHeading({
  title,
  subtitle,
  align = "left",
  className,
  action,
}: {
  title: React.ReactNode;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mb-5 flex flex-col gap-3 sm:mb-6",
        align === "center" ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn(align === "center" && "max-w-2xl")}>
        <h2 className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">{title}</h2>
        {subtitle && <p className="mt-2 text-sm text-muted sm:text-base">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
