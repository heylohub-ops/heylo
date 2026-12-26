import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/payments";
import { isEmailConfigured, sendEmail } from "@/lib/email/resend";
import { buildNewBookingEmail } from "@/lib/email/templates/new-booking";

const EVENT_TYPE = "creator_order_email";

interface BookingNotificationRow {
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
  talent_earnings_pkr: number;
  due_at: string | null;
  occasion: string;
  occasions: { label: string } | { label: string }[] | null;
  talents: {
    id: string;
    display_name: string;
    user_id: string;
    profiles: { email: string | null; full_name: string | null } | { email: string | null; full_name: string | null }[] | null;
  } | {
    id: string;
    display_name: string;
    user_id: string;
    profiles: { email: string | null; full_name: string | null } | { email: string | null; full_name: string | null }[] | null;
  }[] | null;
}

function firstOrNull<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/**
 * Emails the creator once a booking reaches `paid`. Safe to call from webhooks,
 * return pages, and free/test checkout actions: never throws and deduplicates
 * via `booking_events` plus Resend's Idempotency-Key.
 */
export async function notifyCreatorNewBooking(bookingId: string): Promise<void> {
  if (!isEmailConfigured()) {
    console.warn("notifyCreatorNewBooking: RESEND_API_KEY not set; skipping creator email", {
      bookingId,
    });
    return;
  }

  try {
    const admin = createAdminClient();

    // Fast deduplication check in case webhook + return page race closely.
    const { data: existingEvent } = await admin
      .from("booking_events")
      .select("id")
      .eq("booking_id", bookingId)
      .eq("type", EVENT_TYPE)
      .limit(1)
      .maybeSingle();

    if (existingEvent) return;

    const { data: booking, error } = await admin
      .from("bookings")
      .select(
        "id, ref_code, status, service_title, service_kind, is_urgent, delivery_minutes, recipient_name, from_name, instructions, is_gift, talent_earnings_pkr, due_at, occasion, occasions(label), talents!inner(id, display_name, user_id, profiles!talents_user_id_fkey(email, full_name))",
      )
      .eq("id", bookingId)
      .maybeSingle();

    if (error || !booking) {
      console.error("notifyCreatorNewBooking: failed to load booking", {
        bookingId,
        error: error?.message ?? "not found",
      });
      return;
    }

    const row = booking as unknown as BookingNotificationRow;
    if (row.status !== "paid") {
      // e.g. a late payment on an already expired/cancelled order moves straight to `refunded`.
      return;
    }

    const talent = firstOrNull(row.talents);
    const profile = firstOrNull(talent?.profiles);
    const creatorEmail = profile?.email?.trim();
    if (!creatorEmail) {
      console.error("notifyCreatorNewBooking: creator profile has no email", {
        bookingId,
        talentId: talent?.id,
      });
      return;
    }

    const occasionObj = firstOrNull(row.occasions);
    const occasionLabel = occasionObj?.label || row.occasion.replace(/_/g, " ");
    const creatorName = talent?.display_name || profile?.full_name || "Creator";
    const requestsUrl = `${siteUrl()}/studio/requests`;

    const email = buildNewBookingEmail({
      creatorName,
      refCode: row.ref_code,
      serviceTitle: row.service_title,
      serviceKind: row.service_kind,
      isUrgent: row.is_urgent,
      deliveryMinutes: row.delivery_minutes,
      recipientName: row.recipient_name,
      fromName: row.from_name,
      occasionLabel,
      instructions: row.instructions,
      isGift: row.is_gift,
      earningsPkr: row.talent_earnings_pkr,
      dueAtIso: row.due_at,
      requestsUrl,
    });

    const result = await sendEmail({
      to: creatorEmail,
      subject: email.subject,
      html: email.html,
      text: email.text,
      idempotencyKey: `new-booking/${row.id}`,
    });

    if (!result.ok) return;

    const { error: eventError } = await admin.from("booking_events").insert({
      booking_id: row.id,
      actor_id: null,
      type: EVENT_TYPE,
      is_internal: true,
      data: { to: creatorEmail, resend_id: result.id },
    });

    if (eventError) {
      console.error("notifyCreatorNewBooking: failed to log booking_event", {
        bookingId,
        error: eventError.message,
      });
    }
  } catch (err) {
    console.error("notifyCreatorNewBooking: unexpected error", {
      bookingId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
