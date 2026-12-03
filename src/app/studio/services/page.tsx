import { PageTitle, Panel } from "@/components/shared/dashboard-ui";
import { CouponManager } from "@/features/studio/components/coupon-forms";
import { ServiceForm } from "@/features/studio/components/service-form";
import { getFeePct, getMyCoupons, getMyServices, requireTalent } from "@/features/studio/queries";

export default async function StudioServicesPage() {
  const talent = await requireTalent("/studio/services");
  const [services, feePct, coupons] = await Promise.all([
    getMyServices(talent.id),
    getFeePct(talent),
    getMyCoupons(talent.id),
  ]);

  return (
    <>
      <PageTitle title="Services" subtitle="Set what fans pay, how fast you deliver, and any promo codes." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Personal video message">
          <ServiceForm urgent={false} service={services.standard} feePct={feePct} />
        </Panel>
        <Panel title="Urgent video message (1–60 min)">
          <ServiceForm urgent service={services.urgent} feePct={feePct} />
        </Panel>
      </div>
      <Panel title="Coupon codes" className="mt-6">
        <CouponManager coupons={coupons} />
      </Panel>
      <p className="mt-4 text-xs text-muted">Voice messages and live calls are coming later.</p>
    </>
  );
}
