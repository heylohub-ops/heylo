import type { Metadata } from "next";
import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { EmptyState, PageBanner, Panel, formatDate } from "@/components/shared/dashboard-ui";
import { SupportTicketForm } from "@/features/settings/components/settings-panels";
import { getAccountSettings } from "@/features/settings/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Support | HEYLO",
  robots: { index: false, follow: false },
};

const TICKET_STATUS = {
  open: { label: "Open", className: "border-brand/40 bg-brand-soft text-brand" },
  pending: { label: "In progress", className: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  resolved: { label: "Resolved", className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  closed: { label: "Closed", className: "border-border bg-surface-2 text-muted" },
} as const;

export default async function SupportPage() {
  const { tickets, bookingOptions } = await getAccountSettings();
  const open = tickets.filter((t) => t.status === "open" || t.status === "pending").length;

  return (
    <>
      <PageBanner
        title="Support"
        subtitle="Questions about an order, a payment or your account? Message the HEYLO team."
        icon={LifeBuoy}
        tone="violet"
        facts={[{ label: "Open tickets", value: open }]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title="Send a message" className="min-w-0">
          <SupportTicketForm bookings={bookingOptions} />
        </Panel>

        <Panel title="Your tickets" className="min-w-0">
          {tickets.length === 0 ? (
            <EmptyState title="No tickets yet">Anything you send us will be tracked here.</EmptyState>
          ) : (
            <ul className="-my-1 divide-y divide-border">
              {tickets.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-fg">{t.subject}</span>
                    <span className="text-xs text-muted">{formatDate(t.createdAt)}</span>
                  </span>
                  <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium", TICKET_STATUS[t.status].className)}>
                    {TICKET_STATUS[t.status].label}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 border-t border-border pt-3 text-xs text-muted">
            Problem with a specific video? Open it from{" "}
            <Link href="/account/orders" className="font-semibold text-brand hover:underline">
              Orders
            </Link>{" "}
            and use “Actions &amp; support” so we see the order details.
          </p>
        </Panel>
      </div>
    </>
  );
}
