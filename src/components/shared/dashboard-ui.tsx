import Link from "next/link";
import { cn } from "@/lib/utils";

// Building blocks shared by the admin and studio dashboards.

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-fg">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
    </div>
  );
}

export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-surface p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-sm font-semibold text-fg">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({
  label,
  value,
  note,
  href,
  highlight,
}: {
  label: string;
  value: number | string;
  note: string;
  href?: string;
  highlight?: boolean;
}) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-3xl font-extrabold tracking-tight text-fg tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </>
  );
  const className = "block rounded-xl border bg-surface p-5 transition " + (highlight ? "border-brand/60" : "border-border");
  return href ? (
    <Link href={href} className={`${className} hover:border-brand`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
}

export function DashboardSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden>
      <div className="mb-6 h-8 w-48 rounded bg-surface-2" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 rounded-xl bg-surface-2" />
        ))}
      </div>
      <div className="mt-6 h-64 rounded-xl bg-surface-2" />
    </div>
  );
}
