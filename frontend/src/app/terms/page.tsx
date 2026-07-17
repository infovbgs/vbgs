import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms and Conditions governing use of the VBGS Charitable Trust website and donation platform.",
  alternates: { canonical: "/terms" },
};

const EFFECTIVE_DATE = "1 July 2026";
const ORG_NAME = "VBGS Charitable Trust";
const ORG_REG = "AP/2011/04521";
const CONTACT_EMAIL = "vbgssupport@gmail.com";
const CONTACT_PHONE = "+91 98481 86496";

const sections = [
  {
    id: "acceptance",
    heading: "1. Acceptance of Terms",
    body: (
      <>
        <p>
          By accessing or using the VBGS Charitable Trust website (the
          &ldquo;Website&rdquo;), making a donation, submitting a volunteer
          application, or otherwise interacting with our services, you
          (&ldquo;User&rdquo;, &ldquo;you&rdquo;, or &ldquo;your&rdquo;) agree
          to be legally bound by these Terms &amp; Conditions
          (&ldquo;Terms&rdquo;) and our{" "}
          <Link href="/privacypolicy">Privacy Policy</Link>, which is
          incorporated herein by reference.
        </p>
        <p>
          If you do not agree to these Terms, please do not use the Website or
          any of our services. These Terms constitute a binding legal agreement
          between you and {ORG_NAME}, a public charitable trust registered under
          the Indian Trusts Act (Registration No. {ORG_REG}), Andhra Pradesh,
          India.
        </p>
        <p>
          By creating an account or completing a donation, you confirm that you
          are at least 18 years of age and are legally competent to enter into
          a binding agreement.
        </p>
      </>
    ),
  },
  {
    id: "donations",
    heading: "2. Donations and Refund Policy",
    body: (
      <>
        <p>
          <strong>Nature of donations:</strong> All donations made through this
          Website are voluntary contributions to {ORG_NAME} and are applied
          towards our charitable programmes in education, healthcare, and
          community welfare across rural Andhra Pradesh.
        </p>
        <p>
          <strong>80G tax exemption:</strong> {ORG_NAME} holds a valid 80G
          certification under the Income Tax Act, 1961. An 80G receipt will be
          issued to the email address provided at the time of donation. It is
          your responsibility to ensure the accuracy of the details you provide.
        </p>
        <p>
          <strong>Refund policy:</strong> Donations are generally non-refundable
          once disbursed towards programme activities. If a technical error
          results in a duplicate charge, or if a donation is processed
          incorrectly, please contact us within <strong>7 days</strong> of the
          transaction at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Verified
          refund claims will be processed within 14 business days back to the
          original payment method, subject to the payment gateway&apos;s
          refund policy.
        </p>
        <p>
          <strong>Recurring donations:</strong> If you set up a recurring
          monthly donation, it will continue until you cancel it. To cancel,
          contact us at {CONTACT_EMAIL} with your registered email address and
          we will process the cancellation before the next billing cycle.
        </p>
        <p>
          <strong>Use of funds:</strong> We endeavour to allocate donations in
          accordance with the programme or project specified at the time of
          giving. If a specific project is completed, discontinued, or if the
          full target amount is exceeded, donated funds will be redirected to
          our general charitable purposes, which are substantially similar to
          the original purpose.
        </p>
      </>
    ),
  },
  {
    id: "payment",
    heading: "3. Payment Processing",
    body: (
      <>
        <p>
          All payment transactions on this Website are processed by{" "}
          <strong>Razorpay Payments Private Limited</strong> (&ldquo;Razorpay&rdquo;), a
          licensed payment aggregator regulated by the Reserve Bank of India.
          Your card details, net-banking credentials, and UPI information are
          entered directly into Razorpay&apos;s secure payment interface and are
          governed by{" "}
          <a
            href="https://razorpay.com/terms/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Razorpay&apos;s Terms of Service
          </a>{" "}
          and{" "}
          <a
            href="https://razorpay.com/privacy/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </a>
          .
        </p>
        <p>
          {ORG_NAME} does <strong>not</strong> store, log, or have access to
          your full card number, CVV, expiry date, or net-banking passwords.
          We receive only a transaction reference ID and payment confirmation
          status from Razorpay after a successful transaction.
        </p>
        <p>
          By proceeding with a donation, you acknowledge and agree that the
          payment transaction is subject to Razorpay&apos;s terms in addition
          to these Terms.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    heading: "4. Acceptable Use",
    body: (
      <>
        <p>
          You agree to use the Website only for lawful purposes and in a manner
          that does not infringe the rights of, restrict, or inhibit anyone
          else&apos;s use of the Website. Prohibited conduct includes, but is
          not limited to:
        </p>
        <ul>
          <li>
            Submitting false, misleading, or fraudulent information through any
            form on the Website.
          </li>
          <li>
            Attempting to gain unauthorised access to any part of the Website,
            its server, or any server, computer, or database connected to the
            Website.
          </li>
          <li>
            Using the Website to transmit unsolicited commercial communications
            (spam), malware, or harmful code.
          </li>
          <li>
            Impersonating any person or entity, or falsely claiming an
            affiliation with {ORG_NAME}.
          </li>
          <li>
            Using automated tools (bots, scrapers, crawlers) to access the
            Website in a way that imposes a disproportionate load on our
            servers.
          </li>
          <li>
            Engaging in any activity that harasses, abuses, or harms another
            person, including {ORG_NAME} staff and beneficiaries.
          </li>
          <li>
            Attempting to make donations using stolen, fraudulent, or
            unauthorised payment credentials.
          </li>
          <li>
            Using the Website or its donation facilities to launder money or
            finance illegal activities.
          </li>
        </ul>
        <p>
          We reserve the right to investigate and take appropriate legal action
          against anyone who, in our sole discretion, violates this provision.
        </p>
      </>
    ),
  },
  {
    id: "intellectual-property",
    heading: "5. Intellectual Property",
    body: (
      <>
        <p>
          The Website and all of its content — including but not limited to
          text, articles, photographs, illustrations, project reports, the
          VBGS logo, graphic designs, and the underlying source code — are the
          exclusive intellectual property of {ORG_NAME} or its licensors, and
          are protected under the Copyright Act, 1957, the Trade Marks Act,
          1999, and other applicable Indian intellectual property laws.
        </p>
        <p>
          You are granted a limited, non-exclusive, non-transferable,
          revocable licence to access and view the content on the Website
          solely for personal, non-commercial informational purposes. This
          licence does not permit you to:
        </p>
        <ul>
          <li>Copy, reproduce, modify, or distribute Website content without our prior written consent.</li>
          <li>Use our name, logo, or trademarks for any commercial purpose.</li>
          <li>Create derivative works based on our content.</li>
          <li>Frame or mirror the Website on any other website or platform.</li>
        </ul>
        <p>
          Sharing links to our Website and quoting brief excerpts with proper
          attribution for news, educational, or charitable purposes is
          permitted.
        </p>
      </>
    ),
  },
  {
    id: "termination",
    heading: "6. Account Suspension and Termination",
    body: (
      <>
        <p>
          {ORG_NAME} reserves the right, at its sole discretion and without
          prior notice, to suspend or permanently terminate your account and
          access to the Website if you:
        </p>
        <ul>
          <li>Violate any provision of these Terms.</li>
          <li>
            Provide false identity or payment information.
          </li>
          <li>
            Engage in fraudulent, abusive, or illegal conduct in connection
            with the Website or our organisation.
          </li>
          <li>
            Initiate a chargeback in bad faith for a legitimate and
            acknowledged donation.
          </li>
        </ul>
        <p>
          Upon termination, your right to use the Website ceases immediately.
          We may retain data for the period required by law or our data
          retention policy even after account termination. If you believe your
          account has been suspended in error, contact us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </>
    ),
  },
  {
    id: "disclaimers",
    heading: "7. Disclaimers",
    body: (
      <>
        <p>
          THE WEBSITE AND ALL SERVICES PROVIDED THROUGH IT ARE OFFERED ON AN
          &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; BASIS, WITHOUT
          ANY WARRANTY OR REPRESENTATION OF ANY KIND, EXPRESS OR IMPLIED,
          INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS
          FOR A PARTICULAR PURPOSE, TITLE, OR NON-INFRINGEMENT.
        </p>
        <p>
          {ORG_NAME} does not warrant that:
        </p>
        <ul>
          <li>The Website will be uninterrupted, error-free, or free from viruses or other harmful components.</li>
          <li>The information on the Website is always accurate, complete, or current.</li>
          <li>Any defects in the Website will be corrected.</li>
        </ul>
        <p>
          We are not responsible for any third-party websites linked from our
          Website. Links are provided for convenience only and do not imply
          endorsement of the linked site&apos;s content or operators.
        </p>
        <p>
          {ORG_NAME} is not liable for any loss or damage arising from your
          reliance on information obtained from this Website.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    heading: "8. Limitation of Liability",
    body: (
      <>
        <p>
          TO THE FULLEST EXTENT PERMITTED BY APPLICABLE INDIAN LAW, IN NO
          EVENT SHALL {ORG_NAME.toUpperCase()}, ITS TRUSTEES, OFFICERS,
          EMPLOYEES, VOLUNTEERS, AGENTS, OR SERVICE PROVIDERS BE LIABLE FOR ANY
          INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY, OR PUNITIVE
          DAMAGES, INCLUDING BUT NOT LIMITED TO LOSS OF PROFITS, DATA, GOODWILL,
          OR OTHER INTANGIBLE LOSSES, ARISING OUT OF OR IN CONNECTION WITH:
        </p>
        <ul>
          <li>Your use of, or inability to use, the Website or our services.</li>
          <li>Any unauthorised access to or alteration of your data.</li>
          <li>Any third-party conduct or content on the Website.</li>
          <li>Any interruption or cessation of the Website&apos;s transmission.</li>
          <li>Any bugs, viruses, or harmful code transmitted through the Website.</li>
        </ul>
        <p>
          IN ALL CASES, {ORG_NAME.toUpperCase()}&apos;S TOTAL AGGREGATE
          LIABILITY TO YOU FOR ANY CLAIMS ARISING UNDER THESE TERMS SHALL NOT
          EXCEED THE GREATER OF: (A) THE TOTAL AMOUNT OF DONATIONS MADE BY YOU
          TO {ORG_NAME.toUpperCase()} IN THE 12-MONTH PERIOD PRECEDING THE CLAIM,
          OR (B) INR 500 (FIVE HUNDRED RUPEES).
        </p>
        <p>
          Some jurisdictions do not allow the exclusion or limitation of certain
          warranties or liabilities; in such jurisdictions, our liability shall
          be limited to the maximum extent permitted by law.
        </p>
      </>
    ),
  },
  {
    id: "indemnification",
    heading: "9. Indemnification",
    body: (
      <p>
        You agree to indemnify, defend, and hold harmless {ORG_NAME}, its
        trustees, officers, employees, volunteers, and agents from and against
        any and all claims, liabilities, damages, losses, costs, and expenses
        (including reasonable legal fees) arising from: (a) your use of the
        Website; (b) your violation of these Terms; (c) your violation of any
        applicable law or regulation; or (d) any content you submit through
        our Website.
      </p>
    ),
  },
  {
    id: "governing-law",
    heading: "10. Governing Law and Jurisdiction",
    body: (
      <>
        <p>
          These Terms shall be governed by and construed in accordance with the
          laws of the <strong>Republic of India</strong>, without regard to its
          conflict of law principles.
        </p>
        <p>
          Any dispute, claim, or controversy arising out of or relating to
          these Terms or your use of the Website shall be subject to the
          exclusive jurisdiction of the competent courts in{" "}
          <strong>Andhra Pradesh, India</strong>. You hereby submit to the
          personal jurisdiction of such courts.
        </p>
        <p>
          Before initiating legal proceedings, the parties agree to make a good
          faith effort to resolve any dispute by contacting us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    heading: "11. Changes to These Terms",
    body: (
      <p>
        We reserve the right to modify these Terms at any time. When we make
        material changes, we will update the &ldquo;Effective Date&rdquo; at
        the top of this page. For significant changes, we may also send a notice
        to the email address associated with your account. Your continued use of
        the Website after any update constitutes your acceptance of the revised
        Terms. If you do not agree to the updated Terms, please discontinue use
        of the Website.
      </p>
    ),
  },
  {
    id: "contact",
    heading: "12. Contact Us",
    body: (
      <>
        <p>
          If you have any questions, concerns, or complaints about these Terms,
          please contact us:
        </p>
        <ul>
          <li>
            <strong>Email:</strong>{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </li>
          <li>
            <strong>Phone:</strong> {CONTACT_PHONE} (Monday–Sunday, 9 am–6 pm
            IST)
          </li>
          <li>
            <strong>Registered organisation:</strong> {ORG_NAME}, Registration
            No. {ORG_REG}, Andhra Pradesh, India.
          </li>
        </ul>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <div className="bg-paper min-h-screen py-16">
      <div className="mx-auto max-w-3xl px-6 lg:px-8">
        {/* Header */}
        <p className="font-mono text-xs font-semibold tracking-wider text-gold-deep uppercase">
          Legal
        </p>
        <h1 className="text-4xl font-serif font-semibold text-navy mt-3 leading-tight">
          Terms &amp; Conditions
        </h1>
        <p className="mt-4 text-sm text-ink-soft leading-relaxed">
          Effective Date: <strong>{EFFECTIVE_DATE}</strong> &nbsp;|&nbsp; Please
          read these Terms &amp; Conditions carefully before using the{" "}
          {ORG_NAME} website or making a donation. By using our website or
          services, you agree to be bound by these Terms.
        </p>

        {/* Quick-nav */}
        <nav className="mt-8 bg-white border border-line rounded-xl p-5 shadow-diffused">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy mb-3">
            Contents
          </p>
          <ol className="space-y-1">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="text-sm text-teal hover:underline"
                >
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* Sections */}
        <div className="mt-10 space-y-10">
          {sections.map((section) => (
            <div
              id={section.id}
              key={section.id}
              className="border-t border-line pt-8 scroll-mt-24"
            >
              <h2 className="text-lg font-serif font-semibold text-navy">
                {section.heading}
              </h2>
              <div className="mt-3 text-sm text-ink-soft leading-relaxed space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_a]:text-teal [&_a]:underline [&_a]:decoration-teal/40 [&_a:hover]:decoration-teal [&_strong]:text-ink [&_strong]:font-semibold">
                {section.body}
              </div>
            </div>
          ))}
        </div>

        {/* Footer links */}
        <div className="mt-16 border-t border-line pt-8 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <p className="text-xs text-ink-soft">
            &copy; {new Date().getFullYear()} {ORG_NAME}. All rights reserved.
          </p>
          <div className="flex gap-4">
            <Link
              href="/privacypolicy"
              className="text-xs text-teal underline decoration-teal/40 hover:decoration-teal"
            >
              Privacy Policy
            </Link>
            <Link
              href="/contact"
              className="text-xs text-teal underline decoration-teal/40 hover:decoration-teal"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
