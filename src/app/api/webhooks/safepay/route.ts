import { getProvider, InvalidSignatureError } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Safepay webhook (Dashboard > Developers > Endpoints, v2.0.0 events).
 * The source of truth for top-ups: verify signature -> dedupe by event token -> credit.
 * Retries are safe: events are deduped here and crediting is idempotent in SQL.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const provider = getProvider("safepay");

  let event;
  try {
    event = await provider.verifyWebhook(rawBody, request.headers);
  } catch (error) {
    if (error instanceof InvalidSignatureError) {
      console.warn("Safepay webhook rejected:", error.message);
      return Response.json({ error: "invalid signature" }, { status: 400 });
    }
    console.error("Safepay webhook verification error", error);
    return Response.json({ error: "server misconfigured" }, { status: 500 });
  }

  const admin = createAdminClient();

  const { error: logError } = await admin.from("payment_webhook_events").insert({
    provider: provider.id,
    event_token: event.eventId,
    type: event.type,
    tracker: event.providerRef,
    raw: event.raw as object,
  });

  if (logError) {
    // 23505 = we've seen this event already. Check whether it was processed; if a previous
    // attempt failed half-way, fall through and try again.
    if (logError.code !== "23505") {
      console.error("Safepay webhook: could not log event", logError);
      return Response.json({ error: "storage" }, { status: 500 });
    }
    const { data: prior } = await admin
      .from("payment_webhook_events")
      .select("id, processed_at")
      .eq("provider", provider.id)
      .eq("event_token", event.eventId)
      .maybeSingle();
    if (prior?.processed_at) return Response.json({ received: true, duplicate: true });
  }

  const markDone = async (error?: string) => {
    await admin
      .from("payment_webhook_events")
      .update({ processed_at: error ? null : new Date().toISOString(), error: error ?? null })
      .eq("provider", provider.id)
      .eq("event_token", event.eventId);
  };

  if (event.state === "ignored" || !event.providerRef) {
    await markDone();
    return Response.json({ received: true, ignored: true });
  }

  const rpc =
    event.state === "succeeded"
      ? admin.rpc("wallet_credit_topup", {
          p_tracker: event.providerRef,
          p_amount_paisa: event.amountPaisa,
          p_raw: { source: "webhook", event: event.raw },
        })
      : admin.rpc("wallet_fail_topup", { p_tracker: event.providerRef, p_raw: { source: "webhook", event: event.raw } });

  const { error } = await rpc;
  if (error) {
    // P0002 unknown tracker (not ours) and 22023 amount mismatch won't fix themselves on
    // retry: ack them and leave the error on the event row for an admin. Anything else
    // (e.g. a database blip): 500 so Safepay retries.
    const permanent = error.code === "P0002" || error.code === "22023";
    console.error("Safepay webhook: processing failed", { tracker: event.providerRef, error });
    await markDone(error.message);
    return permanent
      ? Response.json({ received: true, ignored: true })
      : Response.json({ error: "processing failed" }, { status: 500 });
  }

  await markDone();
  return Response.json({ received: true });
}
