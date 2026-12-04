import { Tag } from "lucide-react";
import { PageBanner, Panel, StatTile } from "@/components/shared/dashboard-ui";
import { ServiceForm } from "@/features/studio/components/service-form";
import { formatPKR } from "@/lib/utils";
import { getFeePct, getMyServices, requireTalent } from "@/features/studio/queries";

export default async function StudioServicesPage() {
  const talent = await requireTalent("/studio/services");
  const [services, feePct] = await Promise.all([getMyServices(talent.id), getFeePct(talent)]);

  return (
    <>
      <PageBanner title="Services" subtitle="Set what fans pay and how fast you deliver." icon={Tag} tone="amber" />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatTile label="Standard video" icon={Tag} tone="amber" value={services.standard?.price ?? 0} prefix="PKR " note={services.standard?.active ? "Live on your page" : "Not set up yet"} />
        <StatTile label="Urgent video" icon={Tag} tone="rose" value={services.urgent?.price ?? 0} prefix="PKR " note={services.urgent?.active ? "Live on your page" : "Not set up yet"} />
        <StatTile label="HEYLO fee" icon={Tag} tone="violet" value={`${feePct}%`} note={services.standard ? `You keep ${formatPKR(Math.round(services.standard.price * (1 - feePct / 100)))} per standard video` : "Taken from each booking"} />
      </div>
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
