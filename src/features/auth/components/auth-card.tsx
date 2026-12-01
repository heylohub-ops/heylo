import { cn } from "@/lib/utils";

export function AuthCard({
  title,
  subtitle,
  footer,
  className,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-[0_20px_60px_-30px_rgba(37,99,235,0.45)] sm:p-8",
        className,
      )}
    >
      <h1 className="text-2xl font-extrabold tracking-tight text-fg">{title}</h1>
      {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>}
      <div className="mt-6">{children}</div>
      {footer && <div className="mt-6 grid gap-2 border-t border-border pt-5 text-center text-sm text-muted">{footer}</div>}
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wider text-muted" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      or
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** Placeholder with the same height as the forms, so nothing jumps when they stream in. */
export function AuthFormsSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="grid animate-pulse gap-4" aria-hidden>
      <div className="h-11 rounded-md bg-surface-2" />
      <div className="my-1 h-px bg-border" />
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="grid gap-1.5">
          <div className="h-4 w-20 rounded bg-surface-2" />
          <div className="h-11 rounded-md bg-surface-2" />
        </div>
      ))}
      <div className="h-11 rounded-md bg-surface-2" />
    </div>
  );
}
