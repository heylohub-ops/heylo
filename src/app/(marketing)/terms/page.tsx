import type { Metadata } from "next";
import Link from "next/link";
import { legalConfig } from "@/config/legal";
import { LegalPage, type LegalSection } from "@/features/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms & Conditions | HEYLO",
  description: "The rules for using HEYLO, booking a star and receiving a personalised video.",
};

const sections: LegalSection[] = [
  {
    id: "about",
    title: "About these terms",
    content: (
      <>
        <p>
          These Terms &amp; Conditions (&ldquo;Terms&rdquo;) govern your use of the {legalConfig.productName} website,
          mobile experience and related services (together, the &ldquo;Service&rdquo;), operated by{" "}
          {legalConfig.legalName} in {legalConfig.country}.
        </p>
        <p>
          By browsing the Service, creating an account or booking a video, you agree to these Terms. If you do not
          agree, please do not use the Service. These Terms should be read together with our{" "}
          <Link href="/privacy">Privacy Policy</Link> and <Link href="/refunds">Refund Policy</Link>.
        </p>
        <p>
          If you use the Service for a business or on behalf of someone else, you confirm that you have authority to
          accept these Terms for that person or organisation.
        </p>
      </>
    ),
  },
  {
    id: "eligibility",
    title: "Who can use HEYLO",
    content: (
      <>
        <p>
          You must be at least 18 years old and legally able to enter into a binding contract to create an account or
          book a video. By using the Service, you confirm that you meet these requirements.
        </p>
        <p>You also agree to:</p>
        <ul>
          <li>provide accurate, current and complete account information;</li>
          <li>keep your login details secure and not share your account;</li>
          <li>use one account for your own activity, and not create accounts to evade a suspension; and</li>
          <li>tell us promptly if you believe your account has been accessed without permission.</li>
        </ul>
        <p>
          Talent accounts are subject to additional application, verification and conduct requirements. We may decline
          or remove a talent profile at our discretion.
        </p>
      </>
    ),
  },
  {
    id: "our-role",
    title: "Our role",
    content: (
      <>
        <p>
          {legalConfig.productName} is a platform that connects fans with actors, creators, singers, athletes, hosts and
          other talent who record personalised video messages. We provide the marketplace, discovery, payment and
          delivery tools, and customer support.
        </p>
        <p>
          The agreement for a personalised video is between you and the talent who accepts your request. Talent on the
          platform are independent and are not our employees, agents or representatives. Unless we say otherwise in
          writing, we are not the creator or performer of the video and we do not endorse any opinion a talent
          expresses.
        </p>
        <p>
          We may review profiles and orders, remove content, or refuse or cancel a booking where we reasonably believe
          it breaches these Terms, creates a safety risk or is required by law.
        </p>
      </>
    ),
  },
  {
    id: "bookings",
    title: "Accounts, bookings and pricing",
    content: (
      <>
        <p>
          You can browse without an account, but you need one to place an order. When you book, you choose a talent,
          provide the details for the message (such as the recipient&apos;s name, occasion and instructions) and pay the
          price shown at checkout.
        </p>
        <p>
          Your request is an offer to buy a video. A contract is formed only when the talent accepts the request. If a
          talent declines, cannot complete the order or does not respond within the period shown on the platform, we
          will cancel it and return any amount you paid.
        </p>
        <ul>
          <li>Prices, delivery windows and any applicable taxes or fees are shown before you confirm payment.</li>
          <li>We may change prices and availability at any time, but changes will not affect orders already accepted.</li>
          <li>
            You are responsible for the accuracy of the details you provide. We share those details with the talent so
            they can record the video.
          </li>
          <li>
            Do not include another person&apos;s private information, or content you do not have permission to use, in
            your instructions.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "payment",
    title: "Payment",
    content: (
      <>
        <p>
          You fund your HEYLO Wallet upfront through Safepay (supporting cards, Raast and mobile wallets) and pay for
          orders from your wallet balance. Any Safepay processing fee applies at the time you add funds to your wallet,
          and all amounts, service fees or taxes are shown before you confirm.
        </p>
        <p>
          Wallet top-ups are processed by Safepay and its partner financial institutions. By topping up, you authorise
          the charge and agree to the payment provider&apos;s terms. We do not store full card numbers. Wallet credit is
          non-withdrawable and may only be spent on {legalConfig.productName} orders, except where mandatory law requires
          otherwise.
        </p>
        <p>
          An order will not move to the talent until your wallet payment is confirmed. If a top-up or payment is
          reversed, blocked or later found to be fraudulent, we may cancel affected orders and suspend the account.
        </p>
      </>
    ),
  },
  {
    id: "delivery",
    title: "Delivery and revisions",
    content: (
      <>
        <p>
          The delivery window shown on the talent&apos;s page or at checkout is an estimate of when the completed video
          will be available. &ldquo;Instant&rdquo; or one-hour delivery applies only where it is explicitly offered and
          is subject to the talent being available and the order passing our checks.
        </p>
        <p>
          Videos are delivered through your {legalConfig.productName} account or the delivery method we specify. Please
          make sure you can access the account and download or view the video within the period we make it available.
        </p>
        <p>
          If a video is late, incomplete or does not follow your reasonable instructions, contact support. The talent
          may offer a revision where their profile says revisions are included. Additional revisions or changes outside
          the original request may be charged separately.
        </p>
      </>
    ),
  },
  {
    id: "refunds",
    title: "Cancellations and refunds",
    content: (
      <>
        <p>
          You may cancel an order before the talent accepts it. After acceptance, cancellation, late delivery and
          wallet refunds are handled under our <Link href="/refunds">Refund Policy</Link>, which forms part of these
          Terms. Eligible refunds return directly to your HEYLO Wallet with no extra gateway processing fee deducted.
        </p>
        <p>
          Nothing in these Terms or the Refund Policy limits any rights you have under mandatory consumer protection
          law.
        </p>
      </>
    ),
  },
  {
    id: "talent",
    title: "Talent terms",
    content: (
      <>
        <p>
          If you join as talent, you must complete our application and verification process, keep your profile accurate
          and only offer videos you are able to deliver. You are an independent provider, not an employee of{" "}
          {legalConfig.productName}. You are responsible for your own taxes, registrations and compliance with the law.
        </p>
        <ul>
          <li>
            Talent payouts are made after delivery and any applicable clearing period, less our commission and any
            payment or transfer fees. The current rates and payout schedule are shown in the talent dashboard or your
            separate talent agreement.
          </li>
          <li>
            Do not ask customers to pay you outside the platform, share contact details to move a{" "}
            {legalConfig.productName} order off-platform, or solicit customers you met through the Service.
          </li>
          <li>
            Meet the delivery window you advertise, respond to reasonable revision requests and treat customers
            respectfully.
          </li>
          <li>
            We may pause payouts while we investigate a dispute, suspected fraud or a breach of these Terms.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "content",
    title: "Content and intellectual property",
    content: (
      <>
        <h3>Your content</h3>
        <p>
          You keep ownership of the instructions and other material you submit. You grant us a non-exclusive licence to
          use, copy, share with the relevant talent and process that material to provide the Service, handle support and
          comply with the law.
        </p>
        <h3>Delivered videos</h3>
        <p>
          When you pay for a video, you receive a personal, non-commercial licence to view the video and share it with
          the intended recipient and on your personal social channels. You may not sell it, use it in advertising or
          commercial promotion, claim it as your own work or suggest that a talent endorses a product, business or
          cause without written permission.
        </p>
        <h3>Talent content and platform rights</h3>
        <p>
          Talent keep ownership of their own content and grant {legalConfig.productName} a licence to host, reproduce,
          deliver and display it as needed to operate, promote and improve the Service. The {legalConfig.productName}{" "}
          name, logo, website, software and other platform materials belong to us or our licensors. You may not copy,
          modify or redistribute them without permission.
        </p>
        <p>
          If you believe content on the Service infringes your rights, email{" "}
          <a href={`mailto:${legalConfig.supportEmail}`}>{legalConfig.supportEmail}</a> with the details and we will
          review it.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    content: (
      <>
        <p>You must not use the Service to:</p>
        <ul>
          <li>harass, threaten, defame, bully or discriminate against anyone;</li>
          <li>request or share sexual content, nudity, graphic violence or content that exploits or endangers minors;</li>
          <li>promote hatred, illegal activity, self-harm or violence;</li>
          <li>impersonate another person or misrepresent your connection to them;</li>
          <li>share another person&apos;s private information without permission;</li>
          <li>infringe intellectual property, privacy or other rights;</li>
          <li>send spam, malware or misleading requests;</li>
          <li>scrape, reverse engineer, overload or bypass the security or payment systems of the Service; or</li>
          <li>help anyone else do any of the above.</li>
        </ul>
        <p>
          Talent may decline a request and we may cancel an order or suspend an account that breaches these rules.
          Where required, we may report content or activity to the relevant authorities.
        </p>
      </>
    ),
  },
  {
    id: "disclaimers",
    title: "Disclaimers",
    content: (
      <>
        <p>
          The Service is provided on an &ldquo;as available&rdquo; basis. We work to keep it running and accurate, but
          we do not guarantee uninterrupted access, error-free operation or that every talent will always be available.
        </p>
        <p>
          Personalised videos are entertainment. They are not professional advice, and a talent&apos;s views are their
          own. We do not guarantee that a video will produce a particular emotional reaction, include every detail you
          requested or meet expectations that were not part of the order.
        </p>
        <p>
          Any reference to a brand, event, team or organisation is for identification only and does not imply an
          affiliation or endorsement unless we expressly state otherwise.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Limitation of liability",
    content: (
      <>
        <p>
          To the fullest extent permitted by law, {legalConfig.productName} is not liable for indirect, incidental,
          special or consequential loss, or for loss of profit, goodwill, opportunity or data, arising from your use of
          the Service.
        </p>
        <p>
          Our total liability for a claim relating to an order is limited to the amount you paid for that order. This
          does not limit liability that cannot be excluded or capped under applicable law, including your mandatory
          consumer rights.
        </p>
      </>
    ),
  },
  {
    id: "indemnity",
    title: "Indemnity",
    content: (
      <p>
        You agree to indemnify and hold {legalConfig.productName}, its directors, employees and partners harmless from
        reasonable claims, losses, liabilities and costs (including reasonable legal fees) arising from your breach of
        these Terms, your content or instructions, your misuse of the Service, or your infringement of another
        person&apos;s rights.
      </p>
    ),
  },
  {
    id: "termination",
    title: "Suspension and termination",
    content: (
      <>
        <p>
          We may suspend or terminate your access if you breach these Terms, if we reasonably suspect fraud or a safety
          risk, or if we are required to do so by law. Where practical, we will tell you why.
        </p>
        <p>
          You may stop using the Service at any time and ask us to close your account. Closing an account does not
          cancel an order that has already been accepted; we will handle any outstanding order and refund under these
          Terms and the Refund Policy.
        </p>
        <p>
          Provisions that by their nature should survive termination, including payment, content licences, disclaimers,
          liability and governing law, will continue to apply.
        </p>
      </>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party services and links",
    content: (
      <p>
        The Service may include links to third-party websites and use third-party services such as Google sign-in,
        payment providers, hosting and delivery tools. Those services have their own terms and privacy policies. We are
        not responsible for their content, availability or practices, and a link does not mean we endorse them.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    content: (
      <>
        <p>
          We may update these Terms as the Service changes or the law requires. The updated version will be posted here
          with a new &ldquo;last updated&rdquo; date. If a change is material, we will take reasonable steps to notify
          you before it takes effect.
        </p>
        <p>
          By continuing to use the Service after an update, you agree to the revised Terms. If you do not agree, please
          stop using the Service.
        </p>
      </>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    content: (
      <>
        <p>
          These Terms are governed by the laws of {legalConfig.country}, and the courts of {legalConfig.country} have
          jurisdiction over disputes, unless mandatory consumer law gives you the right to bring a claim elsewhere.
        </p>
        <p>
          Before starting formal proceedings, please contact us at{" "}
          <a href={`mailto:${legalConfig.supportEmail}`}>{legalConfig.supportEmail}</a> so we can try to resolve the
          issue informally. Nothing in this section prevents you from contacting a consumer protection authority or
          exercising any other right you have under applicable law.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    content: (
      <>
        <p>
          Questions about these Terms? Contact {legalConfig.legalName} at{" "}
          <a href={`mailto:${legalConfig.supportEmail}`}>{legalConfig.supportEmail}</a>.
        </p>
        <p>
          For privacy requests, use <a href={`mailto:${legalConfig.privacyEmail}`}>{legalConfig.privacyEmail}</a>. See
          our <Link href="/privacy">Privacy Policy</Link> for how we handle personal data.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      href="/terms"
      description="The rules for using HEYLO, booking a personalised video and working with the stars on our platform."
      sections={sections}
    />
  );
}
