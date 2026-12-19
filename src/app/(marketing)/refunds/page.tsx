import type { Metadata } from "next";
import Link from "next/link";
import { legalConfig } from "@/config/legal";
import { LegalPage, type LegalSection } from "@/features/legal/legal-page";

export const metadata: Metadata = {
  title: "Refund Policy | HEYLO",
  description: "How cancellations, late deliveries, revisions and Safepay refunds work when you book a personalised video.",
};

const sections: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    content: (
      <>
        <p>
          This Refund Policy explains when you can cancel an order and when you may be entitled to a refund or
          re-delivery. It forms part of our <Link href="/terms">Terms &amp; Conditions</Link> and applies to orders
          placed through {legalConfig.productName}.
        </p>
        <p>
          Orders on {legalConfig.productName} are paid directly through Safepay. The amount you pay at checkout includes
          the video price, the HEYLO service fee and the Safepay processing fee with the tax on that fee. Refunds are
          sent back through Safepay to the same card, Raast or mobile wallet account you paid with.
        </p>
        <p>
          Safepay does not return its processing fee or the tax on that fee when an order is refunded. So when an order
          is refunded, the amount returned to you is what you paid minus Safepay&apos;s fee and tax. HEYLO&apos;s
          service fee is returned to you as part of the refund.
        </p>
        <p>
          Because every video is made to order, timing matters. We look at whether the talent has accepted the order,
          whether work has started, whether the video was delivered within the promised window and whether the final
          video matches the request. We aim to be fair to both customers and talent.
        </p>
        <p>
          Nothing in this policy limits rights you have under mandatory consumer protection law.
        </p>
      </>
    ),
  },
  {
    id: "before-acceptance",
    title: "Cancelling before a talent accepts",
    content: (
      <>
        <p>
          You can cancel free of charge at any time before the talent accepts your request. We send the amount you paid
          minus Safepay&apos;s fee and tax back through Safepay. HEYLO&apos;s service fee is returned to you.
        </p>
        <p>
          If the talent declines your request or does not accept or respond within the response period shown on the
          platform, we will cancel the order automatically and send the same refund back through Safepay.
        </p>
        <p>
          If you cancel before paying (for example on Safepay&apos;s payment page), nothing is charged.
        </p>
      </>
    ),
  },
  {
    id: "after-acceptance",
    title: "Cancelling after a talent accepts",
    content: (
      <>
        <p>
          Once a talent accepts, they may begin preparing or recording your video. If you cancel after acceptance, any
          refund depends on how much work has already been done and whether the video has been delivered.
        </p>
        <ul>
          <li>
            If the talent has not started work and a cancellation is approved, we will refund the amount you paid minus
            Safepay&apos;s fee and tax back through Safepay. HEYLO&apos;s service fee is returned to you.
          </li>
          <li>
            If work has started but the video has not been delivered, we may offer a partial refund after considering
            the talent&apos;s time and costs. We will explain the proposed amount before completing the cancellation.
            Safepay&apos;s fee and tax are still not returned by Safepay.
          </li>
          <li>
            Once the video has been delivered, the order is generally non-refundable except in the situations described
            below.
          </li>
        </ul>
        <p>
          Contact support as early as possible if you need to cancel. Do not agree to pay a talent outside the platform;
          off-platform payments are not covered by this policy.
        </p>
      </>
    ),
  },
  {
    id: "late-delivery",
    title: "Late delivery",
    content: (
      <>
        <p>
          Each talent displays a delivery window, and any instant option is shown separately. If your video has not been
          delivered within that window, contact support so we can follow up with the talent.
        </p>
        <p>
          If the video is more than 24 hours late and the delay is not caused by missing information from you, you may
          request a refund or choose to wait for delivery. If you have already received a partial remedy, we will take
          that into account. Repeated delays may also lead us to remove a talent from the platform.
        </p>
      </>
    ),
  },
  {
    id: "talent-cannot-deliver",
    title: "If the talent cannot deliver",
    content: (
      <>
        <p>
          If a talent declines your request, becomes unavailable, cannot complete the order or does not deliver, we will
          cancel the order and send the amount you paid minus Safepay&apos;s fee and tax back through Safepay.
          HEYLO&apos;s service fee is returned to you.
        </p>
        <p>
          The money goes back to the card, Raast or mobile wallet account you paid with. The time it takes to appear
          depends on your bank or payment provider.
        </p>
      </>
    ),
  },
  {
    id: "instant",
    title: "Instant and one-hour videos",
    content: (
      <>
        <p>
          &ldquo;Instant&rdquo; or one-hour delivery is available only on profiles that display it. It depends on the
          talent being online, the order passing our checks and the request containing enough detail to record the video.
        </p>
        <p>
          If an instant video is not delivered within the promised hour, we will first try to get it delivered quickly.
          If it is more than 24 hours late, the late-delivery rules above apply.
        </p>
      </>
    ),
  },
  {
    id: "revisions",
    title: "Revisions and corrections",
    content: (
      <>
        <p>
          Some talent include revisions in their price. The number of revisions and the time allowed are shown on the
          talent&apos;s profile or at checkout. If your video contains a factual error, the wrong name or a technical
          fault, tell us promptly and we will ask the talent to correct it.
        </p>
        <p>
          If the talent has used their included revisions and the video still does not reasonably match your request, we
          may offer a full or partial refund. We will look at the original instructions, the delivered video and the
          talent&apos;s revision terms.
        </p>
      </>
    ),
  },
  {
    id: "not-refundable",
    title: "When a refund may not apply",
    content: (
      <>
        <p>
          Except for the Safepay fee and tax described above, which Safepay does not return on any refund, refunds are
          generally not available where:
        </p>
        <ul>
          <li>you simply change your mind after the video has been delivered;</li>
          <li>the issue is caused by incorrect or incomplete details you supplied;</li>
          <li>
            the video differs only in minor creative choices, style or wording that were not part of your instructions;
          </li>
          <li>you ask for content that breaches our Terms or that the talent reasonably declines;</li>
          <li>you paid the talent outside the platform;</li>
          <li>you failed to access or download the video during the availability period; or</li>
          <li>the request was cancelled because of suspected fraud or misuse.</li>
        </ul>
        <p>
          We may still offer a credit or another solution where we think it is fair. Nothing here removes a right you
          have under mandatory consumer law.
        </p>
      </>
    ),
  },
  {
    id: "problems",
    title: "Damaged, incomplete or incorrect videos",
    content: (
      <>
        <p>
          If your video is corrupted, incomplete, cannot be played or clearly does not follow your instructions, contact
          support within 14 days of delivery. Include your order reference, a description of the problem and, where
          possible, a screenshot or clip.
        </p>
        <p>
          We will usually ask the talent to re-deliver or correct the video first. If that is not possible or does not
          resolve the problem, we may offer a refund or partial refund.
        </p>
      </>
    ),
  },
  {
    id: "how-to-request",
    title: "How to request a refund",
    content: (
      <>
        <p>
          Email <a href={`mailto:${legalConfig.supportEmail}`}>{legalConfig.supportEmail}</a> or use the support option
          in your account. Please include:
        </p>
        <ul>
          <li>the order reference or the talent&apos;s name;</li>
          <li>the email address on your account;</li>
          <li>what went wrong and when;</li>
          <li>whether you want a refund or re-delivery; and</li>
          <li>any supporting screenshots or details.</li>
        </ul>
        <p>
          We will acknowledge your request and may ask for more information. Once reviewed and approved, eligible
          refunds are sent through Safepay to the account you paid with.
        </p>
      </>
    ),
  },
  {
    id: "how-paid",
    title: "How refunds are paid (Safepay)",
    content: (
      <>
        <p>
          Money is paid directly to {legalConfig.productName} through Safepay when you place an order (by card, Raast
          or mobile wallet). Refunds are sent back through Safepay as a full or partial refund of your original payment.
        </p>
        <p>
          Safepay does not charge a separate refund fee, but it keeps the original processing fee and the tax on that
          fee. That amount is not returned to us, so it is deducted from your refund. The refund you receive is:
        </p>
        <p>
          <strong>Amount you paid − Safepay&apos;s processing fee and tax</strong>
        </p>
        <p>
          Example: you paid PKR 1,102 for a PKR 1,000 video (PKR 30 HEYLO service fee, PKR 62 Safepay fee and PKR 10
          tax). If the order is cancelled, Safepay keeps PKR 72 and we refund you PKR 1,030. HEYLO&apos;s PKR 30 service
          fee is returned to you.
        </p>
        <p>
          The time it takes for the refund to appear depends on your bank or payment provider. Some payment methods
          support only full refunds, or refunds only within a limited time; where a partial refund is not possible, we
          will tell you before completing the cancellation.
        </p>
      </>
    ),
  },
  {
    id: "chargebacks",
    title: "Chargebacks and payment disputes",
    content: (
      <>
        <p>
          If you have a problem with an order, please contact us before asking your bank or payment provider to reverse
          the payment. A chargeback can take longer to resolve and may lead to your account being paused while we
          investigate.
        </p>
        <p>
          We will cooperate with a genuine payment dispute. Raising a chargeback does not override this policy or your
          obligations under our Terms, and we may recover amounts that were wrongly reversed.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your statutory rights",
    content: (
      <p>
        This policy is a guide to how we handle cancellations and refunds. It does not replace or limit any mandatory
        rights you have under consumer protection law in your jurisdiction. If those rights give you a stronger remedy
        than this policy, you can rely on them.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <>
        <p>
          Questions about a refund? Contact {legalConfig.legalName} at{" "}
          <a href={`mailto:${legalConfig.supportEmail}`}>{legalConfig.supportEmail}</a>.
        </p>
        <p>
          For how we handle personal data during a refund request, see our <Link href="/privacy">Privacy Policy</Link>. For
          the wider rules of using {legalConfig.productName}, see our <Link href="/terms">Terms &amp; Conditions</Link>.
        </p>
      </>
    ),
  },
];

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refund Policy"
      href="/refunds"
      description="What happens when you cancel, a video arrives late, a revision is needed or something goes wrong with an order."
      sections={sections}
    />
  );
}
