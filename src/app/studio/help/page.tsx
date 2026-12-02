import { PageTitle, Panel, formatDate } from "@/components/shared/dashboard-ui";
import { TicketForm } from "@/features/studio/components/ticket-form";
import { getMyTickets, requireTalent } from "@/features/studio/queries";

const STATUS: Record<string, string> = { open: "Open", pending: "In progress", resolved: "Resolved", closed: "Closed" };

export default async function StudioHelpPage() {
  const talent = await requireTalent("/studio/help");
  const tickets = await getMyTickets(talent.userId);

  return (
    <>
      <PageTitle title="Help" subtitle="Problem with a request, payout or your account? Tell us." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Contact HEYLO support">
          <TicketForm />
        </Panel>
        <Panel title="Your messages">
          {tickets.length === 0 ? (
            <p className="text-sm text-muted">You haven&apos;t contacted support yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {tickets.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-fg">{t.subject}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {STATUS[t.status] ?? t.status} · {formatDate(t.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
