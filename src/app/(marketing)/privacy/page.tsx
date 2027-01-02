import type { Metadata } from "next";
import Link from "next/link";
import { legalConfig } from "@/config/legal";
import { LegalPage, type LegalSection } from "@/features/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy | HEYLO",
  description: "What personal data HEYLO collects, why we collect it, who we share it with and the choices you have.",
};

const sections: LegalSection[] = [
  {
    id: "overview",
    title: "Overview and who we are",
    content: (
      <>
        <p>
          This Privacy Policy explains how {legalConfig.legalName} (&ldquo;{legalConfig.productName}&rdquo;, &ldquo;we&rdquo;,
          &ldquo;us&rdquo;) collects, uses, shares and protects personal data when you use our website, mobile experience
          and related services (the &ldquo;Service&rdquo;).
        </p>
        <p>
          For the purposes of applicable data protection law, {legalConfig.legalName} is the controller of the personal
          data described in this policy, except where a talent or another organisation acts as an independent
          controller.
        </p>
        <p>
          We have written this policy to be read alongside our <Link href="/terms">Terms &amp; Conditions</Link> and{" "}
          <Link href="/refunds">Refund Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: "scope",
    title: "Scope",
    content: (
      <>
        <p>
          This policy covers personal data we handle when you visit the Service, create an account, book or receive a
          video, apply to join as talent, contact support or interact with us in other ways.
        </p>
        <p>
          It does not cover the practices of talent, payment providers or other third-party websites and services. Those
          organisations handle personal data under their own privacy policies.
        </p>
      </>
    ),
  },
  {
    id: "data-you-give",
    title: "Information you give us",
    content: (
      <>
        <p>Depending on how you use the Service, you may give us:</p>
        <ul>
          <li>
            <strong>Account details:</strong> your name, email address, password (stored in hashed form by our
            authentication provider), profile photo and account role.
          </li>
          <li>
            <strong>Order details:</strong> the recipient&apos;s name, the occasion, your instructions, the talent you
            choose, video preferences and the messages you exchange about the order.
          </li>
          <li>
            <strong>Favourites and preferences:</strong> stars you save, filters you use and your light or dark theme
            choice.
          </li>
          <li>
            <strong>Talent application details:</strong> stage name, biography, photos, categories, pricing, delivery
            times, identity or verification information where we request it, and payout or tax details.
          </li>
          <li>
            <strong>Payment information:</strong> the payment method, transaction reference and status. Payments are
            handled by third-party providers, and we do not store full card numbers.
          </li>
          <li>
            <strong>Support and communications:</strong> messages, attachments, reviews and other information you send
            to us or post on the Service.
          </li>
        </ul>
        <p>
          Some information is required to create an account or complete an order. If you do not provide it, we may not be
          able to provide the relevant part of the Service.
        </p>
      </>
    ),
  },
  {
    id: "data-we-collect",
    title: "Information we collect automatically",
    content: (
      <>
        <p>
          When you use the Service, we and our service providers may automatically collect technical and usage data,
          including:
        </p>
        <ul>
          <li>IP address, device type, browser and operating system;</li>
          <li>pages viewed, links clicked, search terms and the dates and times of your visits;</li>
          <li>approximate location derived from your IP address;</li>
          <li>error and performance data, and security logs; and</li>
          <li>cookie and session identifiers.</li>
        </ul>
        <p>
          We use this information to operate and secure the Service, understand how it is used, fix problems and improve
          the experience. We do not currently use advertising or third-party analytics cookies on the Service.
        </p>
      </>
    ),
  },
  {
    id: "third-party-data",
    title: "Information from third parties",
    content: (
      <>
        <p>We may receive personal data from:</p>
        <ul>
          <li>
            <strong>Google:</strong> if you choose Google sign-in, we receive your name, email address and profile photo
            from your Google account.
          </li>
          <li>
            <strong>Payment providers:</strong> confirmation that a payment succeeded, failed or was reversed, and
            related transaction details.
          </li>
          <li>
            <strong>Our infrastructure providers:</strong> hosting, authentication, database, storage and email services
            that help us run the Service.
          </li>
          <li>
            <strong>Other users:</strong> for example, when a customer includes information about you in an order or
            when someone refers you to us.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use your information",
    content: (
      <>
        <p>We use personal data to:</p>
        <ul>
          <li>create and manage accounts, and verify identity where necessary;</li>
          <li>process orders, share the details a talent needs, and deliver videos;</li>
          <li>take payments, calculate talent payouts and keep financial records;</li>
          <li>provide customer support and resolve disputes, cancellations and refunds;</li>
          <li>review talent applications and keep profiles accurate and safe;</li>
          <li>personalise features such as favourites, search and recommendations;</li>
          <li>send service messages about your account, orders and policy changes;</li>
          <li>send marketing where you have agreed or where the law allows, with an opt-out;</li>
          <li>monitor, secure and improve the Service, including fraud prevention; and</li>
          <li>comply with legal, tax, regulatory and law-enforcement obligations.</li>
        </ul>
      </>
    ),
  },
  {
    id: "legal-bases",
    title: "Our legal bases",
    content: (
      <>
        <p>
          We rely on different legal bases depending on the purpose and the law that applies to you. These include:
        </p>
        <ul>
          <li>
            <strong>Contract:</strong> to create your account, process orders, deliver videos and provide support you
            request.
          </li>
          <li>
            <strong>Legitimate interests:</strong> to operate, secure and improve the Service, prevent fraud and abuse,
            and promote our business, balanced against your rights.
          </li>
          <li>
            <strong>Consent:</strong> for marketing communications and any optional features that ask for it. You can
            withdraw consent at any time.
          </li>
          <li>
            <strong>Legal obligation:</strong> to keep records, respond to lawful requests and meet tax, consumer and
            other regulatory requirements.
          </li>
        </ul>
        <p>
          If you are in a jurisdiction that uses additional legal bases, such as the EEA or UK, we will rely on the
          equivalent basis recognised there.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and similar technologies",
    content: (
      <>
        <p>
          We use cookies and similar storage to keep you signed in, protect your session, remember preferences and
          understand basic site performance. The main categories are:
        </p>
        <ul>
          <li>
            <strong>Strictly necessary:</strong> authentication and security cookies set by our authentication provider,
            including the session cookie that keeps you logged in.
          </li>
          <li>
            <strong>Functional:</strong> your theme choice, stored locally in your browser.
          </li>
        </ul>
        <p>
          We do not currently use advertising cookies or third-party analytics cookies. If we add non-essential cookies
          later, we will update this policy and ask for consent where required.
        </p>
        <p>
          You can control cookies through your browser settings. Blocking strictly necessary cookies may prevent you from
          signing in or using parts of the Service.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who we share information with",
    content: (
      <>
        <p>We do not sell your personal data. We share it only as needed, including with:</p>
        <ul>
          <li>
            <strong>Talent:</strong> the order details needed to record and deliver your video. Please do not include
            sensitive information you do not want the talent to see.
          </li>
          <li>
            <strong>Service providers:</strong> companies that provide authentication, database, file storage, hosting,
            email, payment and support tools on our behalf.
          </li>
          <li>
            <strong>Payment and fraud-prevention providers:</strong> to process payments and reduce the risk of fraud.
          </li>
          <li>
            <strong>Professional advisers and authorities:</strong> where needed to protect our rights, investigate
            misuse, or comply with a lawful request or court order.
          </li>
          <li>
            <strong>A successor organisation:</strong> if we merge, sell or transfer all or part of our business, subject
            to appropriate safeguards.
          </li>
        </ul>

        <table>
          <thead>
            <tr>
              <th>Provider type</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Supabase</td>
              <td>Authentication, database and file storage.</td>
            </tr>
            <tr>
              <td>Payment proof &amp; transfers</td>
              <td>Transaction IDs and payment screenshots uploaded for admin payment verification and refunds.</td>
            </tr>
            <tr>
              <td>Google</td>
              <td>Optional Google sign-in.</td>
            </tr>
            <tr>
              <td>Hosting and delivery providers</td>
              <td>Serve the website, images and video content.</td>
            </tr>
          </tbody>
        </table>

        <p>
          Providers must handle personal data under their agreements with us and applicable law. Some may act as
          independent controllers for their own compliance and fraud-prevention purposes.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "International transfers",
    content: (
      <p>
        Some of our service providers may process personal data outside Pakistan. Where we transfer personal data
        internationally, we take reasonable steps to ensure it receives an appropriate level of protection, including
        through contractual safeguards and provider security commitments. Contact us if you would like more information
        about the safeguards used for a particular transfer.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep information",
    content: (
      <>
        <p>
          We keep personal data only for as long as needed for the purposes described in this policy, including to
          provide the Service, resolve disputes, prevent fraud and meet legal, tax and accounting requirements.
        </p>
        <ul>
          <li>
            <strong>Account data:</strong> while your account is active, then for a reasonable period afterwards while
            we deal with any remaining issues and legal obligations.
          </li>
          <li>
            <strong>Order and payment records:</strong> for the period required by tax, accounting and consumer law.
          </li>
          <li>
            <strong>Videos:</strong> for the delivery and access period shown on the order, then deleted or archived
            unless we need to keep them for a dispute or legal reason.
          </li>
          <li>
            <strong>Support and application records:</strong> for as long as needed to handle the request and maintain
            appropriate records.
          </li>
        </ul>
        <p>
          When data is no longer needed, we delete it or anonymise it so it can no longer identify you. Some records may
          be kept longer where the law requires or where we need them to establish, exercise or defend a legal claim.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "How we protect information",
    content: (
      <>
        <p>
          We use reasonable technical and organisational measures to protect personal data, including access controls,
          encryption in transit, secure authentication and limited access for people who need it to do their jobs.
        </p>
        <p>
          No method of transmission or storage is completely secure. Please use a strong, unique password, keep your
          login details private and tell us promptly if you suspect unauthorised access. If a security incident affects
          your personal data, we will notify you and the relevant authorities where required by law.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your rights and choices",
    content: (
      <>
        <p>
          Depending on where you live and the law that applies, you may have the right to:
        </p>
        <ul>
          <li>access the personal data we hold about you;</li>
          <li>correct information that is inaccurate or incomplete;</li>
          <li>ask us to delete your personal data;</li>
          <li>ask us to restrict or object to certain processing;</li>
          <li>receive a copy of data you provided in a portable format;</li>
          <li>withdraw consent where we rely on it; and</li>
          <li>complain to a data protection or consumer authority.</li>
        </ul>
        <p>
          To exercise a right, email{" "}
          <a href={`mailto:${legalConfig.privacyEmail}`}>{legalConfig.privacyEmail}</a>. We may ask for information to
          verify your identity and will respond within the period required by applicable law. Some rights have
          exceptions, for example where we must keep records for tax or legal reasons.
        </p>
        <p>
          You can also update some information in your account settings and manage theme or cookie preferences in your
          browser.
        </p>
      </>
    ),
  },
  {
    id: "marketing",
    title: "Marketing communications",
    content: (
      <>
        <p>
          We may send you service messages about your account or orders, which are part of the Service. We will send
          promotional messages only where you have agreed or where the law otherwise allows, and every marketing message
          will include a way to opt out.
        </p>
        <p>
          You can opt out at any time using the unsubscribe link or by contacting us. Opting out of marketing does not
          stop essential service messages such as order updates or security notices.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    content: (
      <p>
        The Service is not intended for anyone under 18, and we do not knowingly collect personal data from children. If
        you believe a child has provided personal data to us, contact{" "}
        <a href={`mailto:${legalConfig.privacyEmail}`}>{legalConfig.privacyEmail}</a> and we will take appropriate steps
        to delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    content: (
      <>
        <p>
          We may update this policy as the Service or the law changes. We will post the new version here with a revised
          &ldquo;last updated&rdquo; date. If a change is material, we will take reasonable steps to notify you before it
          takes effect.
        </p>
        <p>
          Please review this page periodically. The version in force when you use the Service applies to your data.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    title: "Contact and complaints",
    content: (
      <>
        <p>
          For privacy questions or requests, contact our team at{" "}
          <a href={`mailto:${legalConfig.privacyEmail}`}>{legalConfig.privacyEmail}</a>. Our general support address is{" "}
          <a href={`mailto:${legalConfig.supportEmail}`}>{legalConfig.supportEmail}</a>.
        </p>
        <p>
          If you are not satisfied with our response, you may complain to the relevant data protection or consumer
          authority in your jurisdiction. We will cooperate with any such process.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      href="/privacy"
      description="What we collect, why we collect it, who we share it with and the choices you have over your personal data."
      sections={sections}
    />
  );
}
