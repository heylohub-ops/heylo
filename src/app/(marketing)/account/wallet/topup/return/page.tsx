import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { requireUser } from "@/features/auth/queries";
import { safeNext } from "@/features/auth/redirect";
import { TopupReturn } from "@/features/wallet/components/topup-return";
import { confirmTopup } from "@/features/wallet/confirm";

export const metadata: Metadata = {
  title: "Confirming payment | HEYLO",
  robots: { index: false, follow: false },
};

type ReturnSearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Safepay sends the customer here after checkout (?topup=<id>&next=<path>&tracker=...).
 * We ignore the tracker in the URL and re-check our own top-up row with Safepay.
 */
export default function TopupReturnPage({ searchParams }: { searchParams: ReturnSearchParams }) {
  return (
    <div className="py-6 sm:py-10">
      <Suspense fallback={<Pending />}>
        <ReturnContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ReturnContent({ searchParams }: { searchParams: ReturnSearchParams }) {
  const params = await searchParams;
  const topupId = one(params.topup);
  const next = safeNext(one(params.next), "/account/wallet");
  await requireUser(`/account/wallet/topup/return?topup=${encodeURIComponent(topupId)}&next=${encodeURIComponent(next)}`);

  const initial = UUID.test(topupId) ? await confirmTopup(topupId) : { state: "not_found" as const };
  return <TopupReturn topupId={topupId} next={next} initial={initial} />;
}

function Pending() {
  return (
    <div role="status" className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-border bg-surface p-8 text-center">
      <Loader2 className="size-10 animate-spin text-brand" aria-hidden />
      <p className="mt-4 text-sm text-muted">Confirming your payment…</p>
    </div>
  );
}
