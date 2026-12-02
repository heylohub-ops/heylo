import { PageTitle, Panel } from "@/components/shared/dashboard-ui";

export default function StudioEarningsPage() {
  return (
    <>
      <PageTitle title="Earnings" />
      <Panel>
        <p className="text-sm text-muted">Your balance, ledger and payouts will show here once bookings start. Coming soon.</p>
      </Panel>
    </>
  );
}
