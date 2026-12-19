import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { requireUser } from "@/features/auth/queries";
import { confirmBookingPayment } from "@/features/booking/checkout";
import { PaymentReturn } from "@/features/booking/components/payment-return";

export const metadata: Metadata = {
  title: "Confirming payment | HEYLO",
  robots: { index: false, follow: false },
};

type ReturnSearchParams = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Safepay sends the customer here after checkout (?booking=<id>&tracker=...).
 * We ignore the tracker in the URL and re-check our own booking payment with Safepay.
 */
export default function PaymentReturnPage({ searchParams }: { searchParams: ReturnSearchParams }) {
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
  const bookingId = one(params.booking);
  await requireUser(`/account/payment/return?booking=${encodeURIComponent(bookingId)}`);

  const initial = UUID.test(bookingId) ? await confirmBookingPayment(bookingId) : ({ state: "not_found" } as const);
  return <PaymentReturn bookingId={bookingId} initial={initial} />;
}

function Pending() {
  return (
    <div role="status" className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-border bg-surface p-8 text-center">
      <Loader2 className="size-10 animate-spin text-brand" aria-hidden />
      <p className="mt-4 text-sm text-muted">Confirming your payment…</p>
    </div>
  );
}
