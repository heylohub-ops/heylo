"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { legalConfig } from "@/config/legal";
import type { TalentService } from "@/data/talent-profile";
import type { BookingFees } from "../queries";
import { formatPKR } from "@/lib/utils";
import { checkCouponAction, placeOrderAction } from "../actions";
import {
  calculateTotals,
  earliestDeliveryISO,
  MAX_INSTRUCTIONS,
  occasionLabel,
  serviceFor,
  type AppliedPromo,
  type BookingDraft,
  type BookingOrder,
  type BookingTalent,
} from "../models";
import { BookingConfirmation } from "./booking-confirmation";
import { DeliveryStep } from "./delivery-step";
import { DetailsStep } from "./details-step";
import { MessageStep } from "./message-step";
import { MobileOrderSummary, OrderSummary } from "./order-summary";
import { PaymentStep } from "./payment-step";
import { StepProgress } from "./step-progress";

const MIN_INSTRUCTIONS = 20;
const noopSubscribe = () => () => {};
const draftKey = (slug: string) => `heylo:booking:${slug}`;

export function BookingWizard({
  talent,
  services,
  fees,
}: {
  talent: BookingTalent;
  services: TalentService[];
  fees: BookingFees;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fallbackService = services.find((service) => service.popular)?.id ?? services[0].id;
  const requestedService = searchParams.get("service");
  const initialServiceId =
    requestedService && services.some((service) => service.id === requestedService)
      ? requestedService
      : fallbackService;

  const [draft, setDraft] = useState<BookingDraft>({
    serviceId: initialServiceId,
    occasion: "",
    recipientName: "",
    fromName: "",
    isGift: true,
    instructions: "",
    tone: "heartfelt",
    avoid: "",
    deliveryDate: "",
    acceptTerms: false,
  });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState("");
  const [checkingPromo, startPromoCheck] = useTransition();
  const [placing, startPlacing] = useTransition();
  const [submitError, setSubmitError] = useState("");
  const [order, setOrder] = useState<BookingOrder | null>(null);
  const paymentCancelled = searchParams.get("payment") === "cancelled";

  const headingRef = useRef<HTMLDivElement>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);

  const service = serviceFor(services, draft.serviceId);
  const isUrgentService = Boolean(service.isUrgent);
  const totals = useMemo(
    () => calculateTotals(service.price, appliedPromo?.percentOff ?? null, fees, isUrgentService),
    [service.price, appliedPromo, fees, isUrgentService],
  );

  // A visitor who filled the wizard signed out comes back here after login: restore their brief
  // and jump to the final step.
  useEffect(() => {
    const saved = window.sessionStorage.getItem(draftKey(talent.slug));
    if (!saved) return;
    window.sessionStorage.removeItem(draftKey(talent.slug));
    try {
      const restored = JSON.parse(saved) as { draft: BookingDraft; promo: AppliedPromo | null };
      if (!services.some((item) => item.id === restored.draft.serviceId)) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off restore from sessionStorage after login
      setDraft({ ...restored.draft, instructions: restored.draft.instructions.slice(0, MAX_INSTRUCTIONS) });
      setAppliedPromo(restored.promo);
      setStep(3);
    } catch {
      // Ignore a malformed draft.
    }
  }, [talent.slug, services]);

  // Dates depend on "now", so they only exist on the client. The server snapshot is
  // empty and React fills it in after hydration, avoiding a mismatch on the static shell.
  const earliestDate = useSyncExternalStore(
    noopSubscribe,
    () => earliestDeliveryISO(service.deliveryHours),
    () => "",
  );

  useEffect(() => {
    if (!order) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
    confirmationRef.current?.focus({ preventScroll: true });
  }, [order]);

  function update(patch: Partial<BookingDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const keys = Object.keys(patch);
      if (!keys.length || !Object.keys(current).length) return current;
      const next = { ...current };
      for (const key of keys) delete next[key];
      return next;
    });
  }

  function validate(index: number): Record<string, string> {
    const next: Record<string, string> = {};
    const earliest = earliestDate || earliestDeliveryISO(service.deliveryHours);

    if (index === 0) {
      if (!draft.recipientName.trim()) next.recipientName = "Tell us who the video is for.";
      if (!draft.occasion) next.occasion = "Pick the occasion so your star can set the tone.";
    }

    if (index === 1 && draft.instructions.trim().length < MIN_INSTRUCTIONS) {
      next.instructions = `Add a little more detail (at least ${MIN_INSTRUCTIONS} characters). Names and inside jokes help.`;
    }

    if (index === 2) {
      if (!draft.deliveryDate) next.deliveryDate = "Choose the date you need it by.";
      else if (draft.deliveryDate < earliest)
        next.deliveryDate = "This date is sooner than your star can deliver. Pick a later date.";
    }

    if (index === 3 && !draft.acceptTerms) {
      next.acceptTerms = "Please accept the terms and refund policy to place your order.";
    }

    return next;
  }

  function focusError(nextErrors: Record<string, string>) {
    const order: string[] = ["recipientName", "occasion", "instructions", "deliveryDate", "acceptTerms"];
    const first = order.find((key) => nextErrors[key]);
    if (!first) return;
    const selector =
      first === "occasion"
        ? "#occasion-group input"
        : first === "acceptTerms"
          ? "#field-acceptTerms"
          : `#field-${first}`;

    window.setTimeout(() => {
      document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
      document.getElementById("booking-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function goTo(nextStep: number) {
    setStep(nextStep);
    setErrors({});
    window.setTimeout(() => {
      document.getElementById("booking-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
      headingRef.current?.focus({ preventScroll: true });
    }, 0);
  }

  function goNext() {
    const nextErrors = validate(step);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      focusError(nextErrors);
      return;
    }
    goTo(Math.min(step + 1, 3));
  }

  function applyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError("Enter a promo code first.");
      return;
    }
    startPromoCheck(async () => {
      const result = await checkCouponAction(talent.talentId, code);
      if (!result.ok) {
        setPromoError(result.error);
        return;
      }
      setAppliedPromo({ code: result.code, label: result.label, percentOff: result.percentOff });
      setPromoError("");
    });
  }

  function removePromo() {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError("");
  }

  function saveDraft() {
    window.sessionStorage.setItem(draftKey(talent.slug), JSON.stringify({ draft, promo: appliedPromo }));
  }

  function checkoutPath() {
    return `/book/${talent.slug}?service=${encodeURIComponent(draft.serviceId)}`;
  }

  function submitOrder() {
    setSubmitError("");
    startPlacing(async () => {
      const result = await placeOrderAction({
        serviceId: draft.serviceId,
        occasion: draft.occasion as Exclude<BookingDraft["occasion"], "">,
        recipientName: draft.recipientName,
        fromName: draft.fromName,
        isGift: draft.isGift,
        instructions: draft.instructions,
        tone: draft.tone,
        avoid: draft.avoid,
        deliveryDate: draft.deliveryDate,
        couponCode: appliedPromo?.code ?? "",
        acceptTerms: draft.acceptTerms as true,
      });

      if (!result.ok) {
        if (result.needsAuth) {
          saveDraft();
          router.push(`/login?next=${encodeURIComponent(checkoutPath())}`);
          return;
        }
        if (result.fieldErrors && Object.keys(result.fieldErrors).length) {
          setErrors(result.fieldErrors);
        }
        setSubmitError(result.error ?? "We couldn't place your order. Please try again.");
        return;
      }

      if (!result.paid) {
        window.location.assign(result.redirectUrl);
        return;
      }

      setOrder({
        id: result.id,
        code: result.refCode,
        total: result.total,
        status: result.status,
        deliveryDate: draft.deliveryDate,
        serviceName: service.name,
        occasion: occasionLabel(draft.occasion) || "Something special",
        recipientName: draft.recipientName.trim(),
      });
    });
  }

  function placeOrder() {
    const nextErrors = validate(3);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      focusError(nextErrors);
      return;
    }
    submitOrder();
  }

  if (order) {
    return (
      <div ref={confirmationRef} tabIndex={-1} className="outline-none">
        <BookingConfirmation order={order} talent={talent} />
      </div>
    );
  }

  const titles = [
    "Who's the video for?",
    `Instructions for ${talent.firstName}`,
    "When do you need it?",
    "Review and pay",
  ];
  const subtitles = [
    `A few details so ${talent.firstName} can make it feel personal.`,
    `Keep it short and specific. You can edit everything before paying.`,
    `Pick a delivery date and where we should send the finished video.`,
    `One last look. Payment is handled securely by Safepay.`,
  ];

  return (
    <div id="booking-start">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="min-w-0">
          <MobileOrderSummary
            talent={talent}
            service={service}
            draft={draft}
            totals={totals}
            appliedPromo={appliedPromo}
          />

          <StepProgress current={step} onSelect={(index) => index <= step && goTo(index)} />

          <div
            id="booking-card"
            className="mt-5 scroll-mt-24 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7"
          >
            <div ref={headingRef} tabIndex={-1} className="outline-none">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">
                Step {step + 1} of 4
              </p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-fg sm:text-2xl">{titles[step]}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{subtitles[step]}</p>
            </div>

            <div className="mt-6">
              {step === 0 && (
                <DetailsStep draft={draft} services={services} errors={errors} update={update} />
              )}
              {step === 1 && (
                <MessageStep draft={draft} errors={errors} update={update} firstName={talent.firstName} />
              )}
              {step === 2 && (
                <DeliveryStep
                  draft={draft}
                  errors={errors}
                  update={update}
                  earliestDate={earliestDate}
                  deliveryHours={service.deliveryHours}
                  firstName={talent.firstName}
                  urgentAvailable={talent.urgentAvailable}
                />
              )}
              {step === 3 && (
                <PaymentStep
                  draft={draft}
                  update={update}
                  errors={errors}
                  totals={totals}
                  appliedPromo={appliedPromo}
                  promoInput={promoInput}
                  onPromoInput={(value) => {
                    setPromoInput(value);
                    setPromoError("");
                  }}
                  onApplyPromo={applyPromo}
                  onRemovePromo={removePromo}
                  promoError={promoError}
                  checkingPromo={checkingPromo}
                  fees={fees}
                  paymentCancelled={paymentCancelled}
                  onEditDelivery={() => goTo(2)}
                  firstName={talent.firstName}
                />
              )}
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {step > 0 ? (
                  <button
                    type="button"
                    onClick={() => goTo(step - 1)}
                    className={buttonClass("outline", "w-full sm:w-auto")}
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                    Back
                  </button>
                ) : (
                  <Link href={`/t/${talent.slug}`} className={buttonClass("outline", "w-full sm:w-auto")}>
                    <ArrowLeft className="size-4" aria-hidden />
                    Back to profile
                  </Link>
                )}
              </div>

              <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
                {step < 3 ? (
                  <button
                    type="button"
                    onClick={goNext}
                    className={buttonClass("primary", "w-full sm:w-auto")}
                  >
                    Continue
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={placeOrder}
                    disabled={placing}
                    className={buttonClass("primary", "w-full min-w-44 sm:w-auto")}
                  >
                    {placing ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                        Opening secure payment…
                      </>
                    ) : (
                      <>
                        <Lock className="size-4" aria-hidden />
                        {totals.total > 0 ? `Pay ${formatPKR(totals.total)} on Safepay` : "Place free order"}
                      </>
                    )}
                  </button>
                )}
                {submitError && (
                  <p role="alert" className="max-w-sm text-xs text-red-500 sm:text-right">
                    {submitError}
                  </p>
                )}
                <p className="text-[11px] text-muted sm:text-right">
                  {step < 3 ? "No payment until the final step." : "You will finish payment on Safepay's secure page."}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted">
            <Lock className="size-3" aria-hidden />
            Secure checkout · Your details stay private
          </p>
        </div>

        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <OrderSummary
            talent={talent}
            service={service}
            draft={draft}
            totals={totals}
            appliedPromo={appliedPromo}
          />
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-border bg-surface-2/50 p-3.5 text-[11px] leading-relaxed text-muted">
            <Mail className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden />
            <p>
              Questions about delivery? Read the{" "}
              <Link
                href="/refunds"
                className="font-semibold text-brand underline underline-offset-2 hover:text-brand-strong"
              >
                refund policy
              </Link>{" "}
              or email {legalConfig.supportEmail}.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
