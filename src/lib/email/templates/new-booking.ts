import { legalConfig } from "@/config/legal";
import { escapeHtml } from "@/lib/email/resend";
import { formatPKR } from "@/lib/utils";

export interface NewBookingEmailProps {
  creatorName: string;
  refCode: string;
  serviceTitle: string;
  serviceKind: string;
  isUrgent: boolean;
  deliveryMinutes: number;
  recipientName: string;
  fromName: string | null;
  occasionLabel: string;
  instructions: string;
  isGift: boolean;
  earningsPkr: number;
  dueAtIso: string | null;
  requestsUrl: string;
}

function formatDeliveryWindow(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) {
    if (hours % 24 === 0 && hours >= 24) {
      const days = hours / 24;
      return `${days} day${days === 1 ? "" : "s"}`;
    }
    return `${hours} hr${hours === 1 ? "" : "s"}`;
  }
  return `${hours}h ${rem}m`;
}

function formatDueAtPkt(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return (
    new Intl.DateTimeFormat("en-PK", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Karachi",
    }).format(date) + " PKT"
  );
}

/**
 * Renders the HTML and plain-text email sent to a creator when a paid booking lands.
 */
export function buildNewBookingEmail(props: NewBookingEmailProps): {
  subject: string;
  html: string;
  text: string;
} {
  const windowLabel = formatDeliveryWindow(props.deliveryMinutes);
  const dueAtLabel = formatDueAtPkt(props.dueAtIso);
  const earningsLabel = formatPKR(props.earningsPkr);
  const urgentTag = props.isUrgent ? " [URGENT]" : "";

  const subject = `New order${urgentTag} ${props.refCode} · ${props.serviceTitle} (${earningsLabel})`;

  const fromDisplay = props.fromName?.trim() || "A customer";
  const recipientDisplay = props.isGift
    ? `${props.recipientName} (Gift)`
    : props.recipientName;

  const esc = {
    creatorName: escapeHtml(props.creatorName),
    refCode: escapeHtml(props.refCode),
    serviceTitle: escapeHtml(props.serviceTitle),
    serviceKind: escapeHtml(props.serviceKind),
    windowLabel: escapeHtml(windowLabel),
    recipientDisplay: escapeHtml(recipientDisplay),
    fromDisplay: escapeHtml(fromDisplay),
    occasionLabel: escapeHtml(props.occasionLabel),
    earningsLabel: escapeHtml(earningsLabel),
    dueAtLabel: dueAtLabel ? escapeHtml(dueAtLabel) : null,
    requestsUrl: escapeHtml(props.requestsUrl),
    instructionsHtml: escapeHtml(props.instructions.trim() || "No extra notes provided.")
      .replace(/\r?\n/g, "<br />"),
    supportEmail: escapeHtml(legalConfig.supportEmail),
  };

  const badgeHtml = props.isUrgent
    ? `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fef2f2;color:#b91c1c;font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;border:1px solid #fecaca;">Urgent · ${esc.windowLabel}</span>`
    : `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#eef2ff;color:#3730a3;font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;border:1px solid #c7d2fe;">New Order · ${esc.windowLabel}</span>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f5f7;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <tr>
            <td style="padding:24px 28px;background-color:#0b0d14;color:#ffffff;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:18px;font-weight:800;letter-spacing:0.08em;">HEYLO</td>
                  <td align="right" style="font-size:13px;color:#9ca3af;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${esc.refCode}</td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:28px;">
              <div style="margin-bottom:14px;">${badgeHtml}</div>
              <h1 style="margin:0 0 8px;font-size:22px;line-height:1.3;font-weight:700;color:#111827;">
                You&rsquo;ve got a new order, ${esc.creatorName}!
              </h1>
              <p style="margin:0 0 22px;font-size:15px;line-height:1.55;color:#4b5563;">
                <strong>${esc.fromDisplay}</strong> just placed and paid for a request. Head to your Creator Studio to accept it and record your response before the deadline.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;margin-bottom:20px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding:4px 0;font-size:13px;color:#6b7280;width:130px;">Service</td>
                        <td style="padding:4px 0;font-size:14px;font-weight:600;color:#111827;">${esc.serviceTitle} <span style="font-weight:400;color:#6b7280;">(${esc.serviceKind})</span></td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-size:13px;color:#6b7280;">Your earnings</td>
                        <td style="padding:4px 0;font-size:15px;font-weight:700;color:#059669;">${esc.earningsLabel}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-size:13px;color:#6b7280;">Delivery window</td>
                        <td style="padding:4px 0;font-size:14px;font-weight:600;color:#111827;">${esc.windowLabel}${esc.dueAtLabel ? ` <span style="font-weight:400;color:#6b7280;">(by ${esc.dueAtLabel})</span>` : ""}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <div style="margin-bottom:24px;border:1px solid #e5e7eb;border-radius:12px;padding:18px;">
                <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#6b7280;margin-bottom:10px;">
                  Order Brief
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:12px;">
                  <tr>
                    <td style="padding:3px 0;font-size:13px;color:#6b7280;width:110px;">For</td>
                    <td style="padding:3px 0;font-size:14px;font-weight:600;color:#111827;">${esc.recipientDisplay}</td>
                  </tr>
                  <tr>
                    <td style="padding:3px 0;font-size:13px;color:#6b7280;">From</td>
                    <td style="padding:3px 0;font-size:14px;color:#111827;">${esc.fromDisplay}</td>
                  </tr>
                  <tr>
                    <td style="padding:3px 0;font-size:13px;color:#6b7280;">Occasion</td>
                    <td style="padding:3px 0;font-size:14px;color:#111827;">${esc.occasionLabel}</td>
                  </tr>
                </table>
                <div style="border-top:1px solid #f3f4f6;padding-top:12px;font-size:14px;line-height:1.6;color:#1f2937;">
                  ${esc.instructionsHtml}
                </div>
              </div>

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:18px;">
                <tr>
                  <td style="border-radius:10px;background-color:#0b0d14;">
                    <a href="${esc.requestsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                      View Order in Studio &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12px;line-height:1.5;color:#6b7280;">
                Or open directly: <a href="${esc.requestsUrl}" style="color:#4f46e5;text-decoration:underline;">${esc.requestsUrl}</a>
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 28px;background-color:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;line-height:1.5;">
              You received this email because you are a verified creator on HEYLO. Questions? Reply to <a href="mailto:${esc.supportEmail}" style="color:#4b5563;">${esc.supportEmail}</a>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textLines = [
    `HEYLO — New Order ${props.refCode}${urgentTag}`,
    "",
    `Hey ${props.creatorName},`,
    "",
    `${fromDisplay} just placed and paid for an order:`,
    `- Service: ${props.serviceTitle} (${props.serviceKind})`,
    `- Your earnings: ${earningsLabel}`,
    `- Delivery window: ${windowLabel}${dueAtLabel ? ` (by ${dueAtLabel})` : ""}`,
    "",
    "Order Brief:",
    `- For: ${recipientDisplay}`,
    `- From: ${fromDisplay}`,
    `- Occasion: ${props.occasionLabel}`,
    `- Instructions: ${props.instructions.trim() || "No extra notes provided."}`,
    "",
    `Review & fulfill in Studio: ${props.requestsUrl}`,
  ];

  return {
    subject,
    html,
    text: textLines.join("\n"),
  };
}
