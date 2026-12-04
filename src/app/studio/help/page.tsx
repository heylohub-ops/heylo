import { CircleHelp, ChevronDown } from "lucide-react";
import { EmptyState, PageBanner, Panel, formatDate } from "@/components/shared/dashboard-ui";
import { TicketForm } from "@/features/studio/components/ticket-form";
import { getMyTickets, requireTalent } from "@/features/studio/queries";

const FAQ = [
  { q: "When do I get paid?", a: "Earnings become available once a fan's video is completed. Request a payout from the Earnings tab." },
  { q: "How long do I have to deliver?", a: "Each request shows a deadline. Urgent videos are due within the hour you set." },
  { q: "Can I decline a request?", a: "Yes. Decline from the Requests tab and the fan is refunded." },
  { q: "How do I change my price?", a: "Open the Services tab, update the price and save. It applies to new bookings." },
] as const;

const STATUS: Record<string, string> = { open: "Open", pending: "In progress", resolved: "Resolved", closed: "Closed" };

export default async function StudioHelpPage() {
  const talent = await requireTalent("/studio/help");
  const tickets = await getMyTickets(talent.userId);

  return (
    <>
      <PageBanner title="Help" subtitle="Problem with a request, payout or your account? Tell us and we'll help." icon={CircleHelp} tone="violet" facts={[{ label: "Your tickets", value: tickets.length }]} />

      <Panel title="Quick answers" className="mb-6">
        <div className="grid gap-2 md:grid-cols-2">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-xl border border-border bg-surface-2/60 px-4 py-3 open:bg-surface">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-fg">
                {f.q}
                <ChevronDown className="size-4 shrink-0 text-muted transition group-open:rotate-180" aria-hidden />
              </summary>
              <p className="mt-2 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Contact HEYLO support">
          <TicketForm />
        </Panel>
        <Panel title="Your messages">
          {tickets.length === 0 ? (
            <EmptyState title="No messages yet">You haven&apos;t contacted support yet.</EmptyState>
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
