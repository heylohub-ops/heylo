"use client";

import { useActionState } from "react";
import { Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { createCoupon, deleteCoupon, toggleCoupon } from "../actions";
import type { StudioCoupon } from "../queries";

export function CouponManager({ coupons }: { coupons: StudioCoupon[] }) {
  const [state, formAction, pending] = useActionState(createCoupon, undefined);
  const errors = state?.fieldErrors ?? {};
  const values = state?.values ?? {};

  return (
    <div className="grid gap-6">
      <form action={formAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field
          label="Coupon code"
          name="code"
          id="coupon-code"
          required
          maxLength={20}
          placeholder="e.g. STAR15"
          defaultValue={values.code ?? ""}
          error={errors.code}
          className="uppercase"
        />
        <Field
          label="Discount (%)"
          name="discountPct"
          id="coupon-discount"
          type="number"
          inputMode="numeric"
          min={5}
          max={90}
          required
          placeholder="15"
          defaultValue={values.discountPct ?? ""}
          error={errors.discountPct}
        />
        <Field
          label="Max uses (optional)"
          name="maxUses"
          id="coupon-max-uses"
          type="number"
          inputMode="numeric"
          min={1}
          placeholder="Unlimited"
          defaultValue={values.maxUses ?? ""}
          error={errors.maxUses}
        />
        <Field
          label="Expires on (optional)"
          name="expiresAt"
          id="coupon-expires"
          type="date"
          defaultValue={values.expiresAt ?? ""}
          error={errors.expiresAt}
        />

        <div className="sm:col-span-2 lg:col-span-4">
          {state?.error && <FormAlert>{state.error}</FormAlert>}
          {state?.message && <FormAlert tone="success">{state.message}</FormAlert>}
          <Button type="submit" disabled={pending} className="mt-2 w-fit">
            {pending ? "Adding…" : "Add coupon code"}
          </Button>
        </div>
      </form>

      {coupons.length === 0 ? (
        <p className="text-sm text-muted">No coupon codes yet. Create one above to share with your fans.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {coupons.map((coupon) => {
            const expiryText = coupon.expiresAt
              ? new Date(coupon.expiresAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  timeZone: "Asia/Karachi",
                })
              : null;

            return (
              <li key={coupon.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-brand/30 bg-brand-soft px-2.5 py-1 font-mono text-xs font-bold text-brand">
                    <Tag className="size-3.5" aria-hidden />
                    {coupon.code}
                  </span>
                  <span className="font-semibold text-fg">{coupon.discountPct}% off</span>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-xs font-medium",
                      coupon.active
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-border bg-surface-2 text-muted",
                    )}
                  >
                    {coupon.active ? "Active" : "Paused"}
                  </span>
                  <span className="text-xs text-muted">
                    {coupon.maxUses ? `${coupon.usedCount}/${coupon.maxUses} used` : `${coupon.usedCount} used`}
                    {expiryText ? ` · Expires ${expiryText}` : ""}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <form action={toggleCoupon}>
                    <input type="hidden" name="couponId" value={coupon.id} />
                    <input type="hidden" name="active" value={String(!coupon.active)} />
                    <Button type="submit" variant="outline" className="h-8 px-3 text-xs">
                      {coupon.active ? "Pause" : "Activate"}
                    </Button>
                  </form>
                  <form action={deleteCoupon}>
                    <input type="hidden" name="couponId" value={coupon.id} />
                    <Button
                      type="submit"
                      variant="outline"
                      aria-label={`Delete coupon ${coupon.code}`}
                      className="h-8 px-2.5 text-xs text-red-600 hover:border-red-500/50 dark:text-red-400"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </Button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
