import type { Metadata } from "next";
import Link from "next/link";
import { legalConfig } from "@/config/legal";
import { LegalPage, type LegalSection } from "@/features/legal/legal-page";

export const metadata: Metadata = {
  title: "Refund Policy | HEYLO",
  description: "How cancellations, late deliveries, revisions and refunds work when you book a personalised video.",
};

const sections: LegalSection[] = [
  {
    id: "overview",
    title: "Overview",
    content: (
      <>
        <p>
          This Refund Policy explains when you can cancel an order and when you may be entitled to a refund, credit or
          re-delivery. It forms part of our <Link href="/terms">Terms &amp; Conditions</Link> and applies to orders
          placed through {legalConfig.productName}.
        </p>
        <p>
          Orders on {legalConfig.productName} are paid using your HEYLO Wallet balance, which is funded upfront
          through Safepay. When you add money to your wallet via Safepay, the gateway&apos;s processing fee is paid at
          top-up so your wallet receives the full credit amount you chose. When an order is refunded, the approved order
          amount returns directly to your HEYLO Wallet with no extra processing fee deducted.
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
          You can cancel free of charge at any time before the talent accepts your request. The order amount is returned
          directly to your <Link href="/account/wallet">HEYLO Wallet</Link> with no gateway processing fee deducted.
        </p>
        <p>
          If the talent does not accept or respond within the response period shown on the platform, we will cancel the
          order automatically and credit the order amount straight back to your HEYLO Wallet.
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
            If the talent has not started work and a cancellation is approved, we will refund the full order amount back
            to your HEYLO Wallet with no additional payment processing fee deducted. Any checkout service fee or tax
            shown separately when placing the order is non-refundable except where required by law.
          </li>
          <li>
            If work has started but the video has not been delivered, we may offer a partial wallet refund after
            considering the talent&apos;s time and costs. We will explain the proposed amount before completing the
            cancellation.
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
          request a full refund or choose to wait for delivery. If you have already received a partial remedy, we will
          take that into account. Repeated delays may also lead us to remove a talent from the platform.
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
          cancel the order and credit the order amount straight back to your HEYLO Wallet.
        </p>
        <p>
          Your refunded balance is available immediately in your wallet, so you can rebook with another talent or save
          it for a future order.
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
          may offer a full or partial wallet refund. We will look at the original instructions, the delivered video and
          the talent&apos;s revision terms.
        </p>
      </>
    ),
  },
  {
    id: "not-refundable",
    title: "When a refund may not apply",
    content: (
      <>
        <p>Refunds are generally not available where:</p>
        <ul>
          <li>you simply change your mind after the video has been delivered;</li>
          <li>
            wallet top-ups themselves or the Safepay processing fee paid when adding money to your wallet (wallet credit
            is non-withdrawable unless mandatory law requires otherwise);
          </li>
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
          <li>whether you want a refund, re-delivery or credit; and</li>
          <li>any supporting screenshots or details.</li>
        </ul>
        <p>
          We will acknowledge your request and may ask for more information. Once reviewed and approved, eligible
          refunds are credited directly to your HEYLO Wallet.
        </p>
      </>
    ),
  },
  {
    id: "how-paid",
    title: "How refunds are paid (Safepay & HEYLO Wallet)",
    content: (
      <>
        <p>
          Money enters {legalConfig.productName} when you add credit to your HEYLO Wallet through Safepay (by card,
          Raast or mobile wallet). Any Safepay payment processing fee is charged upfront when you top up your wallet and
          is non-refundable, except where mandatory law requires otherwise.
        </p>
        <p>
          Because gateway processing fees are already settled at wallet top-up, no second processing fee is deducted
          when an order is refunded. For declined, expired, cancelled or approved disputed orders, the exact order
          amount is credited directly back into your <Link href="/account/wallet">HEYLO Wallet</Link> and is immediately
          available in your balance for any future order.
        </p>
        <p>
          Any separate order service fee or tax displayed at checkout is non-refundable once an order is placed, unless
          required by law. HEYLO Wallet balances and order refunds stay in your wallet as platform credit and cannot be
          cashed out or transferred back to a card, bank account or mobile wallet via Safepay, except where mandatory
          consumer protection law requires otherwise.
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
