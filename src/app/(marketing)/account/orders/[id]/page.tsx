import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, Clock, Film, RefreshCw, Star, XCircle } from "lucide-react";
import { Panel, formatDate } from "@/components/shared/dashboard-ui";
import { OrderActivity, OrderTracker } from "@/components/shared/order-tracker";
import { buttonClass } from "@/components/ui/button";
import { getManualPaymentAccounts } from "@/features/booking/queries";
import { BookingStatusBadge, dueLabel } from "@/features/studio/components/booking-ui";
import {
  CancelOrderForm,
  CompleteOrderButton,
  DisputeOrderForm,
  OrderHelpForm,
  ReviewOrderForm,
} from "@/features/orders/components/order-customer-controls";
import { OrderDeliveryActions } from "@/features/orders/components/order-delivery-actions";
import { OrderPaymentForm } from "@/features/orders/components/order-payment-form";
import { getOrderDetail } from "@/features/orders/queries";
import { formatPKR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order details | HEYLO",
  robots: { index: false, follow: false },
};

type OrderDetailParams = Promise<{ id: string }>;

export default function OrderDetailPage({ params }: { params: OrderDetailParams }) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderDetailContent params={params} />
    </Suspense>
  );
}

async function OrderDetailContent({ params }: { params: OrderDetailParams }) {
  const { id } = await params;
  const [order, accounts] = await Promise.all([getOrderDetail(id), getManualPaymentAccounts()]);
  if (!order) notFound();

  const canComplete = order.viewer.isCustomer && order.status === "delivered";
  const canDispute = order.viewer.isCustomer && order.status === "delivered";
  const canCancel =
    order.viewer.isCustomer &&
    (order.status === "requested" || order.status === "pending_payment" || order.status === "paid");
  const canPay = order.viewer.isCustomer && order.status === "pending_payment";
  const canReview = order.viewer.isCustomer && (order.status === "delivered" || order.status === "completed");
  const deadline = dueLabel(order.dueAt);

  return (
    <>
      <section className="relative mb-6 overflow-hidden rounded-2xl border border-border bg-surface/80 p-5 shadow-sm sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-20 size-72 rounded-full bg-brand/15 blur-3xl" />
        <div className="relative">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-brand">
                <ArrowLeft className="size-3.5" aria-hidden /> Back to orders
              </Link>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">For {order.recipientName}</h1>
                <span className="rounded bg-surface px-2 py-0.5 font-mono text-xs text-muted border border-border">{order.refCode}</span>
                <BookingStatusBadge status={order.status} />
                {order.isUrgent && (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    Urgent
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">
                {order.serviceTitle} from{" "}
                {order.talentSlug ? (
                  <Link href={`/t/${order.talentSlug}`} className="font-semibold text-fg hover:text-brand">
                    {order.talentName}
                  </Link>
                ) : (
                  <span className="font-semibold text-fg">{order.talentName}</span>
                )}
                {" · "}
                {order.occasionLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {order.viewer.isCreator && (
                <Link href="/studio/requests" className={buttonClass("outline", "gap-2")}>
                  Manage in Studio
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
              {order.talentSlug && (
                <Link href={`/book/${order.talentSlug}`} className={buttonClass("outline", "gap-2")}>
                  <RefreshCw className="size-4" aria-hidden />
                  Book again
                </Link>
              )}
            </div>
          </div>

          {order.viewer.isCreator && !order.viewer.isCustomer && (
            <div className="mt-4 rounded-xl border border-brand/30 bg-brand-soft/60 px-4 py-3 text-sm text-fg">
              You are viewing an incoming fan order sent to your studio. Accept, record and upload videos from{" "}
              <Link href="/studio/deliveries" className="font-semibold text-brand underline">
                Studio Deliveries
              </Link>
              .
            </div>
          )}
        </div>
      </section>

      <OrderTracker
        className="mb-6"
        order={order}
        events={order.events}
        creatorName={order.talentName}
        audience={order.viewer.isCustomer ? "fan" : order.viewer.isCreator ? "creator" : "admin"}
        countdown={deadline}
        note={order.declineReason ? `Note: ${order.declineReason}` : null}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 content-start gap-6">
          {order.status === "declined" && (
            <Panel title="Order request rejected" action={<XCircle className="size-4 text-red-500" aria-hidden />}>
              <p className="text-sm text-fg">
                {order.talentName} couldn&apos;t take this request, so no payment was collected.
              </p>
              {order.declineReason && (
                <p className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                  Reason: {order.declineReason}
                </p>
              )}
              <div className="mt-4">
                <Link href="/browse" className={buttonClass("outline")}>
                  Browse other creators
                </Link>
              </div>
            </Panel>
          )}

          {canPay && (
            <Panel title="Complete your payment">
              <OrderPaymentForm
                bookingId={order.id}
                refCode={order.refCode}
                totalPkr={order.totalPkr}
                accounts={accounts}
                previousRejection={order.paymentProof?.status === "failed" ? order.paymentProof.rejectionReason : null}
              />
            </Panel>
          )}

          {order.status === "payment_under_review" && (
            <Panel title="Payment under review" action={<Clock className="size-4 text-sky-500" aria-hidden />}>
              <p className="text-sm text-muted">
                We received your payment screenshot and Transaction ID. Our admin team is verifying the transfer and
                will notify you by email once approved.
              </p>
              {order.paymentProof && (
                <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-2/50 p-4 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-xs text-muted">Method</span>
                    <span className="font-semibold uppercase text-fg">
                      {order.paymentProof.method === "card" ? "Bank Card / Bank Transfer" : order.paymentProof.method}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-xs text-muted">Transaction ID</span>
                    <span className="font-mono font-semibold text-fg">{order.paymentProof.transactionId}</span>
                  </div>
                  {order.paymentProof.proofUrl && (
                    <a
                      href={order.paymentProof.proofUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block overflow-hidden rounded-lg border border-border bg-surface"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={order.paymentProof.proofUrl}
                        alt="Submitted payment screenshot"
                        className="max-h-64 w-full object-contain"
                      />
                    </a>
                  )}
                </div>
              )}
            </Panel>
          )}

          {order.hasDeliveryFile && (
            <Panel title="Your video" action={<Film className="size-4 text-brand" aria-hidden />}>
              {order.videoUrl ? (
                <div className="grid gap-4">
                  <video src={order.videoUrl} controls playsInline preload="metadata" className="aspect-video w-full rounded-xl bg-black" />
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted">
                      {order.deliveredAt ? `Delivered ${formatDate(order.deliveredAt)}` : "Ready to watch & share"}
                    </p>
                    <OrderDeliveryActions videoUrl={order.videoUrl} refCode={order.refCode} talentName={order.talentName} />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-surface-2/60 p-4 text-sm text-muted">
                  Your video has been uploaded by {order.talentName}, but the playback link could not be generated right now. Refresh the
                  page or contact support below if this persists.
                </div>
              )}

              {canComplete && (
                <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted">Happy with your video? Mark it completed or leave a review below.</p>
                  <CompleteOrderButton bookingId={order.id} />
                </div>
              )}
            </Panel>
          )}

          {canReview && (
            <Panel title={order.review ? "Your review" : "Leave a review"} action={<Star className="size-4 text-amber-500" aria-hidden />}>
              <ReviewOrderForm bookingId={order.id} talentName={order.talentName} existing={order.review} />
              {order.review?.reply && (
                <div className="mt-4 rounded-xl border border-border bg-surface-2/60 p-3 text-sm">
                  <p className="text-xs font-semibold text-brand">{order.talentName} replied</p>
                  <p className="mt-1 text-fg">{order.review.reply}</p>
                </div>
              )}
            </Panel>
          )}

          <Panel title="Booking brief">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Recipient</dt>
                <dd className="font-medium text-fg">{order.recipientName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">From</dt>
                <dd className="font-medium text-fg">{order.fromName || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Occasion</dt>
                <dd className="font-medium text-fg">{order.occasionLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Gift</dt>
                <dd className="font-medium text-fg">{order.isGift ? "Yes" : "No"}</dd>
              </div>
            </dl>
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-xs font-medium text-muted">Instructions</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-fg">{order.instructions}</p>
            </div>
          </Panel>

          {order.events.length > 0 && (
            <Panel title="Activity">
              <OrderActivity
                events={order.events}
                audience={order.viewer.isCustomer ? "fan" : order.viewer.isCreator ? "creator" : "admin"}
                creatorName={order.talentName}
              />
            </Panel>
          )}
        </div>

        <aside className="grid min-w-0 content-start gap-6">
          <Panel title="Creator">
            <div className="flex items-center gap-3">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-surface-2">
                {order.talentAvatarUrl ? (
                  <Image src={order.talentAvatarUrl} alt={order.talentName} fill sizes="48px" className="object-cover" />
                ) : (
                  <span className="grid size-full place-items-center font-bold text-muted">
                    {order.talentName.slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate text-sm font-bold text-fg">
                  {order.talentName}
                  {order.talentVerified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Verified" />}
                </p>
                {order.talentSlug && (
                  <Link href={`/t/${order.talentSlug}`} className="text-xs font-medium text-brand hover:underline">
                    View profile →
                  </Link>
                )}
              </div>
            </div>
          </Panel>

          <Panel title="Receipt">
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{order.serviceTitle}</dt>
                <dd className="tabular-nums text-fg">{formatPKR(order.subtotalPkr)}</dd>
              </div>
              {order.customerFeePkr > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">HEYLO service fee</dt>
                  <dd className="tabular-nums text-fg">{formatPKR(order.customerFeePkr)}</dd>
                </div>
              )}
              {order.safepayFeePkr > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">Processing fee</dt>
                  <dd className="tabular-nums text-fg">{formatPKR(order.safepayFeePkr)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2 font-bold">
                <dt className="text-fg">Total</dt>
                <dd className="tabular-nums text-fg">{formatPKR(order.totalPkr)}</dd>
              </div>
            </dl>
          </Panel>

          {order.viewer.isCustomer && (
            <Panel title="Actions & support">
              <div className="grid gap-3">
                {canCancel && <CancelOrderForm bookingId={order.id} />}
                {canDispute && <DisputeOrderForm bookingId={order.id} />}
                <OrderHelpForm bookingId={order.id} refCode={order.refCode} />
                {order.tickets.length > 0 && (
                  <div className="border-t border-border pt-3">
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">Support tickets</p>
                    <ul className="space-y-1 text-xs text-muted">
                      {order.tickets.map((t) => (
                        <li key={t.id} className="flex justify-between gap-2">
                          <span className="truncate text-fg">{t.subject}</span>
                          <span className="shrink-0 capitalize">{t.status}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Panel>
          )}
        </aside>
      </div>
    </>
  );
}

function OrderDetailSkeleton() {
  return (
    <div>
      <div className="h-36 animate-pulse rounded-2xl border border-border bg-surface" />
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      </div>
    </div>
  );
}
