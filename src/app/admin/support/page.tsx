import { BookingStatusBadge } from "@/features/studio/components/booking-ui";
import { AdminBookingActions } from "@/features/admin/components/booking-actions";
import { AdminTicketActions } from "@/features/admin/components/ticket-actions";
import { PageTitle, Panel, formatDate } from "@/features/admin/components/admin-ui";
import { getAdminSupportData } from "@/features/admin/queries";
import { cn, formatPKR } from "@/lib/utils";

const TICKET_STYLE: Record<string, string> = {
  open: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  pending: "border-brand/40 bg-brand-soft text-brand",
  resolved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  closed: "border-border bg-surface-2 text-muted",
};

export default async function AdminSupportPage() {
  const { tickets, disputes } = await getAdminSupportData();

  return (
    <>
      <PageTitle
        title="Support & Disputes"
        subtitle="Manage customer and creator support tickets and resolve disputed bookings."
      />

      <Panel title={`Disputed bookings (${disputes.length})`}>
        {disputes.length === 0 ? (
          <p className="text-sm text-muted">No active booking disputes.</p>
        ) : (
          <ul className="divide-y divide-border">
            {disputes.map((b) => (
              <li key={b.id} className="grid gap-3 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-fg">{b.refCode}</span>
                  <BookingStatusBadge status={b.status} />
                  <span className="text-sm font-medium text-fg">
                    {b.customerName ?? "Customer"} → {b.talentName}
                  </span>
                  <span className="ml-auto text-sm font-semibold text-fg tabular-nums">{formatPKR(b.totalPkr)}</span>
                </div>
                <p className="text-xs text-muted">
                  For {b.recipientName} ({b.occasionLabel}) · Created {formatDate(b.createdAt)}
                </p>
                <AdminBookingActions bookingId={b.id} status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={`Support tickets (${tickets.length})`} className="mt-6">
        {tickets.length === 0 ? (
          <p className="text-sm text-muted">No support tickets yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {tickets.map((t) => (
              <li key={t.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-fg">{t.subject}</h3>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
                      TICKET_STYLE[t.status] ?? TICKET_STYLE.closed,
                    )}
                  >
                    {t.status}
                  </span>
                  <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 text-xs capitalize text-muted">
                    {t.priority}
                  </span>
                  {t.bookingRef && <span className="font-mono text-xs text-brand">{t.bookingRef}</span>}
                  <span className="ml-auto text-xs text-muted">{formatDate(t.createdAt)}</span>
                </div>

                <p className="mt-1 text-xs text-muted">
                  From {t.userName ?? "User"}
                  {t.userEmail ? ` (${t.userEmail})` : ""}
                  {t.userRole ? ` · ${t.userRole}` : ""}
                </p>

                <p className="mt-2 whitespace-pre-wrap rounded-lg bg-surface-2 px-3.5 py-2.5 text-sm text-fg">
                  {t.body}
                </p>

                <AdminTicketActions ticket={t} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
