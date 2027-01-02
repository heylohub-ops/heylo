import { PageTitle, Panel, formatDate } from "@/features/admin/components/admin-ui";
import { PlatformSettingsForm } from "@/features/admin/components/settings-form";
import { getPlatformSettings } from "@/features/admin/queries";

export default async function AdminSettingsPage() {
  const settings = await getPlatformSettings();

  return (
    <>
      <PageTitle
        title="Platform Settings"
        subtitle="Configure commission, customer service fees, receiving payment accounts and completion windows."
      />

      <Panel title="Commission, payment accounts & lifecycle">
        <PlatformSettingsForm settings={settings} />
        {settings.updatedAt && (
          <p className="mt-4 text-xs text-muted">Last updated {formatDate(settings.updatedAt)}</p>
        )}
      </Panel>
    </>
  );
}
