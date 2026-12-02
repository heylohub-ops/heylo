import { PageTitle, Panel } from "@/components/shared/dashboard-ui";

export default function StudioRequestsPage() {
  return (
    <>
      <PageTitle title="Requests" />
      <Panel>
        <p className="text-sm text-muted">Incoming booking requests will appear here once fans can book you. Coming soon.</p>
      </Panel>
    </>
  );
}
