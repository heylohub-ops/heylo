import "server-only";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "HEYLO <orders@heylohub.com>";

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey?: string;
}

export type SendEmailResult =
  | { ok: true; id: string | null }
  | { ok: false; skipped?: boolean; error: string };

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sends a transactional email through Resend's HTTP API. Never throws so
 * caller flows (webhooks, order confirmation) remain resilient if email fails.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn("sendEmail: RESEND_API_KEY is not configured; skipping email", {
      subject: input.subject,
    });
    return { ok: false, skipped: true, error: "RESEND_API_KEY is not configured" };
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  if (input.idempotencyKey) {
    headers["Idempotency-Key"] = input.idempotencyKey;
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const payload = (await response.json().catch(() => null)) as
      | { id?: string; message?: string; name?: string }
      | null;

    if (!response.ok) {
      const errorMsg =
        payload?.message || payload?.name || `Resend HTTP ${response.status}`;
      console.error("sendEmail: Resend rejected email", {
        status: response.status,
        error: errorMsg,
        subject: input.subject,
      });
      return { ok: false, error: errorMsg };
    }

    return { ok: true, id: payload?.id ?? null };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown network error";
    console.error("sendEmail: request failed", {
      error: message,
      subject: input.subject,
    });
    return { ok: false, error: message };
  }
}
