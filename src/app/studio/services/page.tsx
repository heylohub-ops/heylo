import { PageTitle, Panel } from "@/components/shared/dashboard-ui";
import { ServiceForm } from "@/features/studio/components/service-form";
import { getFeePct, getMyServices, requireTalent } from "@/features/studio/queries";

export default async function StudioServicesPage() {
  const talent = await requireTalent("/studio/services");
  const [services, feePct] = await Promise.all([getMyServices(talent.id), getFeePct(talent)]);

  return (
    <>
      <PageTitle title="Services" subtitle="Set what fans pay and how fast you deliver." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Personal video message">
          <ServiceForm urgent={false} service={services.standard} feePct={feePct} />
        </Panel>
        <Panel title="Urgent video message (1–60 min)">
          <ServiceForm urgent service={services.urgent} feePct={feePct} />
        </Panel>
      </div>
      <p className="mt-4 text-xs text-muted">Voice messages and live calls are coming later.</p>
    </>
  );
}
