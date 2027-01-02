import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site";
import { isEmailConfigured, sendEmail } from "@/lib/email/resend";
import {
  buildNewRequestTalentEmail,
  buildPaymentApprovedCustomerEmail,
  buildPaymentApprovedTalentEmail,
  buildPaymentRejectedCustomerEmail,
  buildPaymentSubmittedCustomerEmail,
  buildRequestAcceptedCustomerEmail,
  buildRequestPlacedCustomerEmail,
  buildRequestRejectedCustomerEmail,
  type BookingEmailContext,
} from "@/lib/email/templates/booking-emails";

interface LoadedBooking {
  id: string;
  status: string;
  totalPkr: number;
  creatorEmail: string | null;
  customerEmail: string | null;
  ctx: BookingEmailContext;
}

function firstOrNull<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

async function loadBooking(bookingId: string): Promise<LoadedBooking | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("bookings")
    .select(
      "id, ref_code, status, service_title, service_kind, is_urgent, delivery_minutes, recipient_name, from_name, instructions, is_gift, total_pkr, talent_earnings_pkr, due_at, occasion, occasions(label), customer:profiles!bookings_customer_id_fkey(email, full_name), talents!inner(id, display_name, user_id, profiles!talents_user_id_fkey(email, full_name))",
    )
    .eq("id", bookingId)
    .maybeSingle();

  if (error || !data) {
    console.error("notifications: failed to load booking", {
      bookingId,
      error: error?.message ?? "not found",
    });
    return null;
  }

  const row = data as unknown as {
    id: string;
    ref_code: string;
    status: string;
    service_title: string;
    service_kind: string;
    is_urgent: boolean;
    delivery_minutes: number;
    recipient_name: string;
    from_name: string | null;
    instructions: string;
    is_gift: boolean;
    total_pkr: number;
    talent_earnings_pkr: number;
    due_at: string | null;
    occasion: string;
    occasions: { label: string } | { label: string }[] | null;
    customer: { email: string | null; full_name: string | null } | { email: string | null; full_name: string | null }[] | null;
    talents: {
      display_name: string;
      profiles: { email: string | null; full_name: string | null } | { email: string | null; full_name: string | null }[] | null;
    } | {
      display_name: string;
      profiles: { email: string | null; full_name: string | null } | { email: string | null; full_name: string | null }[] | null;
    }[] | null;
  };

  const talent = firstOrNull(row.talents);
  const talentProfile = firstOrNull(talent?.profiles);
  const customerProfile = firstOrNull(row.customer);
  const occasionObj = firstOrNull(row.occasions);

  return {
    id: row.id,
    status: row.status,
    totalPkr: row.total_pkr,
    creatorEmail: talentProfile?.email?.trim() || null,
    customerEmail: customerProfile?.email?.trim() || null,
    ctx: {
      refCode: row.ref_code,
      creatorName: talent?.display_name || talentProfile?.full_name || "Creator",
      customerName: customerProfile?.full_name || row.from_name || "A customer",
      serviceTitle: row.service_title,
      serviceKind: row.service_kind,
      isUrgent: row.is_urgent,
      deliveryMinutes: row.delivery_minutes,
      recipientName: row.recipient_name,
      fromName: row.from_name,
      occasionLabel: occasionObj?.label || row.occasion.replace(/_/g, " "),
      instructions: row.instructions,
      isGift: row.is_gift,
      totalPkr: row.total_pkr,
      earningsPkr: row.talent_earnings_pkr,
      dueAtIso: row.due_at,
    },
  };
}

async function logEmailEvent(bookingId: string, type: string, data: Record<string, unknown>) {
  const admin = createAdminClient();
  const { error } = await admin.from("booking_events").insert({
    booking_id: bookingId,
    actor_id: null,
    type,
    is_internal: true,
    data,
  });
  if (error) console.error(`notifications: failed to log ${type}`, { bookingId, error: error.message });
}

/** Sends initial order-request emails to BOTH the creator and the customer. */
export async function notifyOrderRequestPlaced(bookingId: string): Promise<void> {
  if (!isEmailConfigured()) return;
  try {
    const loaded = await loadBooking(bookingId);
    if (!loaded) return;

    const origin = siteUrl();
    const tasks: Promise<void>[] = [];

    if (loaded.creatorEmail) {
      const email = buildNewRequestTalentEmail(loaded.ctx, `${origin}/studio/requests`);
      tasks.push(
        sendEmail({
          to: loaded.creatorEmail,
          subject: email.subject,
          html: email.html,
          text: email.text,
          idempotencyKey: `request-talent/${loaded.id}`,
        }).then(async (res) => {
          if (res.ok) await logEmailEvent(loaded.id, "creator_request_email", { to: loaded.creatorEmail, resend_id: res.id });
        }),
      );
    }

    if (loaded.customerEmail) {
      const email = buildRequestPlacedCustomerEmail(loaded.ctx, `${origin}/account/orders/${loaded.id}`);
      tasks.push(
        sendEmail({
          to: loaded.customerEmail,
          subject: email.subject,
          html: email.html,
          text: email.text,
          idempotencyKey: `request-customer/${loaded.id}`,
        }).then(async (res) => {
          if (res.ok) await logEmailEvent(loaded.id, "customer_request_email", { to: loaded.customerEmail, resend_id: res.id });
        }),
      );
    }

    await Promise.all(tasks);
  } catch (err) {
    console.error("notifyOrderRequestPlaced failed", { bookingId, error: err instanceof Error ? err.message : String(err) });
  }
}

/** Emails the customer when the creator accepts or rejects their order request. */
export async function notifyCustomerRequestDecision(
  bookingId: string,
  accepted: boolean,
  reason?: string | null,
): Promise<void> {
  if (!isEmailConfigured()) return;
  try {
    const loaded = await loadBooking(bookingId);
    if (!loaded?.customerEmail) return;

    const orderUrl = `${siteUrl()}/account/orders/${loaded.id}`;
    const email = accepted
      ? buildRequestAcceptedCustomerEmail(loaded.ctx, orderUrl, loaded.status === "pending_payment")
      : buildRequestRejectedCustomerEmail(loaded.ctx, orderUrl, reason?.trim() || null);

    const res = await sendEmail({
      to: loaded.customerEmail,
      subject: email.subject,
      html: email.html,
      text: email.text,
      idempotencyKey: `decision-customer/${loaded.id}/${accepted ? "accept" : "reject"}`,
    });
    if (res.ok) {
      await logEmailEvent(loaded.id, accepted ? "customer_accepted_email" : "customer_rejected_email", {
        to: loaded.customerEmail,
        resend_id: res.id,
      });
    }
  } catch (err) {
    console.error("notifyCustomerRequestDecision failed", { bookingId, error: err instanceof Error ? err.message : String(err) });
  }
}

/** Emails the customer confirming their payment screenshot & transaction ID are under admin review. */
export async function notifyCustomerPaymentSubmitted(
  bookingId: string,
  methodLabel: string,
  transactionId: string,
): Promise<void> {
  if (!isEmailConfigured()) return;
  try {
    const loaded = await loadBooking(bookingId);
    if (!loaded?.customerEmail) return;

    const orderUrl = `${siteUrl()}/account/orders/${loaded.id}`;
    const email = buildPaymentSubmittedCustomerEmail(loaded.ctx, orderUrl, methodLabel, transactionId);

    const res = await sendEmail({
      to: loaded.customerEmail,
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
    if (res.ok) {
      await logEmailEvent(loaded.id, "customer_payment_submitted_email", {
        to: loaded.customerEmail,
        resend_id: res.id,
      });
    }
  } catch (err) {
    console.error("notifyCustomerPaymentSubmitted failed", { bookingId, error: err instanceof Error ? err.message : String(err) });
  }
}

/** Emails the customer (and creator on approval) when admin approves or rejects payment proof. */
export async function notifyPaymentReviewResult(
  bookingId: string,
  approved: boolean,
  reason?: string | null,
): Promise<void> {
  if (!isEmailConfigured()) return;
  try {
    const loaded = await loadBooking(bookingId);
    if (!loaded) return;

    const origin = siteUrl();
    const tasks: Promise<void>[] = [];

    if (loaded.customerEmail) {
      const orderUrl = `${origin}/account/orders/${loaded.id}`;
      const email = approved
        ? buildPaymentApprovedCustomerEmail(loaded.ctx, orderUrl)
        : buildPaymentRejectedCustomerEmail(loaded.ctx, orderUrl, reason?.trim() || null);

      tasks.push(
        sendEmail({
          to: loaded.customerEmail,
          subject: email.subject,
          html: email.html,
          text: email.text,
          ...(approved ? { idempotencyKey: `payment-approved-customer/${loaded.id}` } : {}),
        }).then(async (res) => {
          if (res.ok) {
            await logEmailEvent(loaded.id, approved ? "customer_payment_approved_email" : "customer_payment_rejected_email", {
              to: loaded.customerEmail,
              resend_id: res.id,
            });
          }
        }),
      );
    }

    if (approved && loaded.creatorEmail) {
      const email = buildPaymentApprovedTalentEmail(loaded.ctx, `${origin}/studio/deliveries`);
      tasks.push(
        sendEmail({
          to: loaded.creatorEmail,
          subject: email.subject,
          html: email.html,
          text: email.text,
          idempotencyKey: `payment-approved-talent/${loaded.id}`,
        }).then(async (res) => {
          if (res.ok) {
            await logEmailEvent(loaded.id, "creator_payment_approved_email", {
              to: loaded.creatorEmail,
              resend_id: res.id,
            });
          }
        }),
      );
    }

    await Promise.all(tasks);
  } catch (err) {
    console.error("notifyPaymentReviewResult failed", { bookingId, error: err instanceof Error ? err.message : String(err) });
  }
}
