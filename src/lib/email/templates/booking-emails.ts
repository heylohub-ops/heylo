import { legalConfig } from "@/config/legal";
import { escapeHtml } from "@/lib/email/resend";
import { formatPKR } from "@/lib/utils";

export function formatDeliveryWindow(minutes: number): string {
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

export function formatDueAtPkt(iso: string | null): string | null {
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

interface EmailShellOptions {
  subject: string;
  refCode: string;
  badgeText: string;
  badgeTone: "brand" | "urgent" | "success" | "warning" | "danger";
  heading: string;
  introHtml: string;
  summaryRows: { label: string; value: string; highlight?: boolean }[];
  brief?: {
    recipientName: string;
    fromName: string | null;
    occasionLabel: string;
    instructions: string;
    isGift: boolean;
  };
  extraNoteHtml?: string;
  ctaLabel: string;
  ctaUrl: string;
  footerNote: string;
  textSummary: string[];
}

const BADGE_STYLES: Record<EmailShellOptions["badgeTone"], string> = {
  brand: "background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;",
  urgent: "background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;",
  success: "background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;",
  warning: "background:#fffbeb;color:#92400e;border:1px solid #fde68a;",
  danger: "background:#fef2f2;color:#991b1b;border:1px solid #fecaca;",
};

function renderEmail(opts: EmailShellOptions): { subject: string; html: string; text: string } {
  const escRef = escapeHtml(opts.refCode);
  const escCtaUrl = escapeHtml(opts.ctaUrl);
  const escSupport = escapeHtml(legalConfig.supportEmail);

  const summaryHtml = opts.summaryRows
    .map(
      (row) => `
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#6b7280;width:140px;">${escapeHtml(row.label)}</td>
        <td style="padding:4px 0;font-size:${row.highlight ? "15px" : "14px"};font-weight:${row.highlight ? "700" : "600"};color:${row.highlight ? "#059669" : "#111827"};">${escapeHtml(row.value)}</td>
      </tr>`,
    )
    .join("");

  const briefHtml = opts.brief
    ? (() => {
        const recipientDisplay = opts.brief.isGift
          ? `${opts.brief.recipientName} (Gift)`
          : opts.brief.recipientName;
        const fromDisplay = opts.brief.fromName?.trim() || "A customer";
        const instructionsHtml = escapeHtml(
          opts.brief.instructions.trim() || "No extra notes provided.",
        ).replace(/\r?\n/g, "<br />");
        return `
        <div style="margin-bottom:24px;border:1px solid #e5e7eb;border-radius:12px;padding:18px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#6b7280;margin-bottom:10px;">
            Request Brief
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:12px;">
            <tr>
              <td style="padding:3px 0;font-size:13px;color:#6b7280;width:110px;">For</td>
              <td style="padding:3px 0;font-size:14px;font-weight:600;color:#111827;">${escapeHtml(recipientDisplay)}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;font-size:13px;color:#6b7280;">From</td>
              <td style="padding:3px 0;font-size:14px;color:#111827;">${escapeHtml(fromDisplay)}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;font-size:13px;color:#6b7280;">Occasion</td>
              <td style="padding:3px 0;font-size:14px;color:#111827;">${escapeHtml(opts.brief.occasionLabel)}</td>
            </tr>
          </table>
          <div style="border-top:1px solid #f3f4f6;padding-top:12px;font-size:14px;line-height:1.6;color:#1f2937;">
            ${instructionsHtml}
          </div>
        </div>`;
      })()
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(opts.subject)}</title>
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
                  <td align="right" style="font-size:13px;color:#9ca3af;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escRef}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <div style="margin-bottom:14px;">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;${BADGE_STYLES[opts.badgeTone]}">${escapeHtml(opts.badgeText)}</span>
              </div>
              <h1 style="margin:0 0 8px;font-size:22px;line-height:1.3;font-weight:700;color:#111827;">
                ${escapeHtml(opts.heading)}
              </h1>
              <p style="margin:0 0 22px;font-size:15px;line-height:1.55;color:#4b5563;">
                ${opts.introHtml}
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;margin-bottom:20px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      ${summaryHtml}
                    </table>
                  </td>
                </tr>
              </table>

              ${opts.extraNoteHtml ? `<div style="margin-bottom:20px;border:1px solid #e5e7eb;border-radius:12px;padding:14px 16px;background-color:#f9fafb;font-size:14px;line-height:1.55;color:#1f2937;">${opts.extraNoteHtml}</div>` : ""}

              ${briefHtml}

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:18px;">
                <tr>
                  <td style="border-radius:10px;background-color:#0b0d14;">
                    <a href="${escCtaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                      ${escapeHtml(opts.ctaLabel)} &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12px;line-height:1.5;color:#6b7280;">
                Or open directly: <a href="${escCtaUrl}" style="color:#4f46e5;text-decoration:underline;">${escCtaUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;line-height:1.5;">
              ${escapeHtml(opts.footerNote)} Questions? Email <a href="mailto:${escSupport}" style="color:#4b5563;">${escSupport}</a>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [...opts.textSummary, "", `${opts.ctaLabel}: ${opts.ctaUrl}`].join("\n");
  return { subject: opts.subject, html, text };
}

export interface BookingEmailContext {
  refCode: string;
  creatorName: string;
  customerName: string;
  serviceTitle: string;
  serviceKind: string;
  isUrgent: boolean;
  deliveryMinutes: number;
  recipientName: string;
  fromName: string | null;
  occasionLabel: string;
  instructions: string;
  isGift: boolean;
  totalPkr: number;
  earningsPkr: number;
  dueAtIso: string | null;
}

export function buildNewRequestTalentEmail(ctx: BookingEmailContext, requestsUrl: string) {
  const windowLabel = formatDeliveryWindow(ctx.deliveryMinutes);
  const earningsLabel = formatPKR(ctx.earningsPkr);
  const urgentTag = ctx.isUrgent ? " [URGENT]" : "";
  const subject = `New order request${urgentTag} ${ctx.refCode} · ${ctx.serviceTitle} (${earningsLabel})`;
  const fromDisplay = ctx.fromName?.trim() || ctx.customerName;

  return renderEmail({
    subject,
    refCode: ctx.refCode,
    badgeText: ctx.isUrgent ? `Urgent Request · ${windowLabel}` : `New Request · ${windowLabel}`,
    badgeTone: ctx.isUrgent ? "urgent" : "brand",
    heading: `New order request for you, ${ctx.creatorName}!`,
    introHtml: `<strong>${escapeHtml(fromDisplay)}</strong> wants to book you. Review the details in your Studio Requests tab and accept or reject based on your availability.`,
    summaryRows: [
      { label: "Service", value: `${ctx.serviceTitle} (${ctx.serviceKind})` },
      { label: "Your earnings", value: earningsLabel, highlight: true },
      { label: "Delivery window", value: windowLabel },
    ],
    brief: {
      recipientName: ctx.recipientName,
      fromName: ctx.fromName,
      occasionLabel: ctx.occasionLabel,
      instructions: ctx.instructions,
      isGift: ctx.isGift,
    },
    ctaLabel: "Accept or Reject in Studio",
    ctaUrl: requestsUrl,
    footerNote: "You received this email because you are a verified creator on HEYLO.",
    textSummary: [
      `HEYLO — New Order Request ${ctx.refCode}${urgentTag}`,
      `Hey ${ctx.creatorName}, ${fromDisplay} sent a request:`,
      `- Service: ${ctx.serviceTitle}`,
      `- Your earnings: ${earningsLabel}`,
      `- For: ${ctx.recipientName}`,
      `- Occasion: ${ctx.occasionLabel}`,
      `- Instructions: ${ctx.instructions}`,
    ],
  });
}

export function buildRequestPlacedCustomerEmail(ctx: BookingEmailContext, orderUrl: string) {
  const windowLabel = formatDeliveryWindow(ctx.deliveryMinutes);
  const totalLabel = ctx.totalPkr > 0 ? formatPKR(ctx.totalPkr) : "Free";
  return renderEmail({
    subject: `Request sent ${ctx.refCode} · Waiting for ${ctx.creatorName}`,
    refCode: ctx.refCode,
    badgeText: "Request Sent",
    badgeTone: "brand",
    heading: `Your request has been sent to ${ctx.creatorName}!`,
    introHtml: `No payment is required yet. <strong>${escapeHtml(ctx.creatorName)}</strong> will review your brief and accept or reject the request. We&rsquo;ll email you as soon as they respond.`,
    summaryRows: [
      { label: "Creator", value: ctx.creatorName },
      { label: "Service", value: ctx.serviceTitle },
      { label: "Delivery window", value: windowLabel },
      { label: "Order total", value: totalLabel, highlight: true },
    ],
    brief: {
      recipientName: ctx.recipientName,
      fromName: ctx.fromName,
      occasionLabel: ctx.occasionLabel,
      instructions: ctx.instructions,
      isGift: ctx.isGift,
    },
    ctaLabel: "Track Request",
    ctaUrl: orderUrl,
    footerNote: "You received this confirmation because you placed an order request on HEYLO.",
    textSummary: [
      `HEYLO — Request Sent ${ctx.refCode}`,
      `Your request to ${ctx.creatorName} (${ctx.serviceTitle}) has been received.`,
      `Total once accepted: ${totalLabel}. No payment is needed until ${ctx.creatorName} accepts.`,
    ],
  });
}

export function buildRequestAcceptedCustomerEmail(
  ctx: BookingEmailContext,
  orderUrl: string,
  needsPayment: boolean,
) {
  const totalLabel = formatPKR(ctx.totalPkr);
  if (!needsPayment) {
    return renderEmail({
      subject: `${ctx.creatorName} accepted your request ${ctx.refCode}!`,
      refCode: ctx.refCode,
      badgeText: "Accepted · Ready to Record",
      badgeTone: "success",
      heading: `${ctx.creatorName} accepted your request!`,
      introHtml: `No payment is due for this order. <strong>${escapeHtml(ctx.creatorName)}</strong> can now record and send your video.`,
      summaryRows: [
        { label: "Creator", value: ctx.creatorName },
        { label: "Service", value: ctx.serviceTitle },
        { label: "Order total", value: "Free", highlight: true },
      ],
      ctaLabel: "View Order",
      ctaUrl: orderUrl,
      footerNote: "Thank you for booking on HEYLO.",
      textSummary: [
        `HEYLO — Request Accepted ${ctx.refCode}`,
        `${ctx.creatorName} accepted your request. No payment is due.`,
      ],
    });
  }

  return renderEmail({
    subject: `Action required: ${ctx.creatorName} accepted ${ctx.refCode} — Pay ${totalLabel}`,
    refCode: ctx.refCode,
    badgeText: "Approved · Payment Required",
    badgeTone: "warning",
    heading: `${ctx.creatorName} accepted your request!`,
    introHtml: `Open your order to view our <strong>JazzCash, Easypaisa, and Bank Card</strong> deposit details, send <strong>${escapeHtml(totalLabel)}</strong>, and upload your Transaction ID and payment screenshot.`,
    summaryRows: [
      { label: "Creator", value: ctx.creatorName },
      { label: "Service", value: ctx.serviceTitle },
      { label: "Amount to pay", value: totalLabel, highlight: true },
    ],
    ctaLabel: "Pay & Upload Screenshot",
    ctaUrl: orderUrl,
    footerNote: "Once you upload your payment screenshot, our admin team will verify it so recording can begin.",
    textSummary: [
      `HEYLO — Request Accepted ${ctx.refCode}`,
      `${ctx.creatorName} accepted your request!`,
      `Amount to pay: ${totalLabel} (via JazzCash, Easypaisa, or Bank Card).`,
      `Open your order to view bank details and upload your transaction ID & screenshot.`,
    ],
  });
}

export function buildRequestRejectedCustomerEmail(
  ctx: BookingEmailContext,
  orderUrl: string,
  reason: string | null,
) {
  return renderEmail({
    subject: `Update on your request ${ctx.refCode} · ${ctx.creatorName} couldn't take it`,
    refCode: ctx.refCode,
    badgeText: "Request Rejected",
    badgeTone: "danger",
    heading: `${ctx.creatorName} rejected your order request`,
    introHtml: `Unfortunately, <strong>${escapeHtml(ctx.creatorName)}</strong> is unable to take this request right now. No payment was charged.`,
    summaryRows: [
      { label: "Creator", value: ctx.creatorName },
      { label: "Service", value: ctx.serviceTitle },
      { label: "Status", value: "Rejected" },
    ],
    extraNoteHtml: reason
      ? `<strong>Reason from creator:</strong> ${escapeHtml(reason)}`
      : undefined,
    ctaLabel: "View Order",
    ctaUrl: orderUrl,
    footerNote: "You can browse other creators on HEYLO any time.",
    textSummary: [
      `HEYLO — Request Rejected ${ctx.refCode}`,
      `${ctx.creatorName} rejected your request. No payment was taken.`,
      ...(reason ? [`Reason: ${reason}`] : []),
    ],
  });
}

export function buildPaymentSubmittedCustomerEmail(
  ctx: BookingEmailContext,
  orderUrl: string,
  methodLabel: string,
  transactionId: string,
) {
  return renderEmail({
    subject: `Payment under review for ${ctx.refCode}`,
    refCode: ctx.refCode,
    badgeText: "Payment Under Review",
    badgeTone: "warning",
    heading: "We received your payment details",
    introHtml: `Your payment screenshot and transaction ID have been submitted and are now <strong>under review</strong> by our admin team. We&rsquo;ll email you as soon as your payment is approved.`,
    summaryRows: [
      { label: "Creator", value: ctx.creatorName },
      { label: "Amount", value: formatPKR(ctx.totalPkr), highlight: true },
      { label: "Method", value: methodLabel },
      { label: "Transaction ID", value: transactionId },
    ],
    ctaLabel: "View Order Status",
    ctaUrl: orderUrl,
    footerNote: "Admin verification usually happens quickly during business hours.",
    textSummary: [
      `HEYLO — Payment Under Review ${ctx.refCode}`,
      `We received your ${methodLabel} payment proof (Transaction ID: ${transactionId}) for ${formatPKR(ctx.totalPkr)}.`,
      `Our admin team is reviewing it and will notify you once approved.`,
    ],
  });
}

export function buildPaymentApprovedCustomerEmail(ctx: BookingEmailContext, orderUrl: string) {
  const dueAtLabel = formatDueAtPkt(ctx.dueAtIso);
  return renderEmail({
    subject: `Payment approved for ${ctx.refCode}! ${ctx.creatorName} is notified`,
    refCode: ctx.refCode,
    badgeText: "Payment Approved",
    badgeTone: "success",
    heading: "Your payment is approved!",
    introHtml: `Our team verified your payment for <strong>${escapeHtml(ctx.refCode)}</strong>. <strong>${escapeHtml(ctx.creatorName)}</strong> can now record and deliver your personalised video.`,
    summaryRows: [
      { label: "Creator", value: ctx.creatorName },
      { label: "Service", value: ctx.serviceTitle },
      { label: "Paid", value: formatPKR(ctx.totalPkr), highlight: true },
      ...(dueAtLabel ? [{ label: "Expected by", value: dueAtLabel }] : []),
    ],
    ctaLabel: "Track Your Order",
    ctaUrl: orderUrl,
    footerNote: "We'll notify you as soon as your video is uploaded.",
    textSummary: [
      `HEYLO — Payment Approved ${ctx.refCode}`,
      `Your payment of ${formatPKR(ctx.totalPkr)} was approved. ${ctx.creatorName} will now record your video.`,
    ],
  });
}

export function buildPaymentApprovedTalentEmail(ctx: BookingEmailContext, deliveriesUrl: string) {
  const dueAtLabel = formatDueAtPkt(ctx.dueAtIso);
  const earningsLabel = formatPKR(ctx.earningsPkr);
  return renderEmail({
    subject: `Payment confirmed for ${ctx.refCode} · Ready to record`,
    refCode: ctx.refCode,
    badgeText: "Paid · Ready to Record",
    badgeTone: "success",
    heading: `Order ${ctx.refCode} is paid and ready for your video!`,
    introHtml: `Payment for the request you accepted has been verified. Head to Studio Deliveries to record and upload the video${dueAtLabel ? ` before <strong>${escapeHtml(dueAtLabel)}</strong>` : ""}.`,
    summaryRows: [
      { label: "Service", value: ctx.serviceTitle },
      { label: "Your earnings", value: earningsLabel, highlight: true },
      ...(dueAtLabel ? [{ label: "Deadline", value: dueAtLabel }] : []),
    ],
    brief: {
      recipientName: ctx.recipientName,
      fromName: ctx.fromName,
      occasionLabel: ctx.occasionLabel,
      instructions: ctx.instructions,
      isGift: ctx.isGift,
    },
    ctaLabel: "Upload Video in Studio",
    ctaUrl: deliveriesUrl,
    footerNote: "You received this email because you are a verified creator on HEYLO.",
    textSummary: [
      `HEYLO — Payment Confirmed ${ctx.refCode}`,
      `Payment is verified. Upload your video in Studio Deliveries.`,
      `Your earnings: ${earningsLabel}`,
    ],
  });
}

export function buildPaymentRejectedCustomerEmail(
  ctx: BookingEmailContext,
  orderUrl: string,
  reason: string | null,
) {
  return renderEmail({
    subject: `Payment verification issue for ${ctx.refCode} — Please resubmit`,
    refCode: ctx.refCode,
    badgeText: "Action Needed",
    badgeTone: "danger",
    heading: "We couldn't verify your payment screenshot",
    introHtml: `Our admin team could not verify the payment details submitted for <strong>${escapeHtml(ctx.refCode)}</strong>. Please open your order and resubmit a clear screenshot and valid Transaction ID.`,
    summaryRows: [
      { label: "Creator", value: ctx.creatorName },
      { label: "Amount due", value: formatPKR(ctx.totalPkr), highlight: true },
    ],
    extraNoteHtml: reason
      ? `<strong>Admin note:</strong> ${escapeHtml(reason)}`
      : undefined,
    ctaLabel: "Resubmit Payment Proof",
    ctaUrl: orderUrl,
    footerNote: "If you already paid and believe this is a mistake, please contact support with your receipt.",
    textSummary: [
      `HEYLO — Payment Verification Issue ${ctx.refCode}`,
      `We could not verify your payment proof. Please resubmit a valid Transaction ID and screenshot.`,
      ...(reason ? [`Reason: ${reason}`] : []),
    ],
  });
}
