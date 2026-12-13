import LegalShell from '@/components/legal/LegalShell';

export const metadata = {
  title: 'Contact · PlateArchitect',
  description: 'Contact PlateArchitect on WhatsApp +94 72 956 7777 or support@platearchitect.com — bank-transfer activation, refunds, account and privacy help.',
};

export default function ContactPage() {
  return (
    <LegalShell
      title="Contact Us"
      subtitle="Real humans, two channels. WhatsApp is fastest for payment activation; email is best for anything you want in writing."
      updated="13 December 2026"
      sections={[
        {
          heading: 'WhatsApp — fastest',
          paragraphs: [
            'Message us on WhatsApp at +94 72 956 7777. This is the number for bank-transfer slips, activation, plan questions, cancellations and refund requests.',
            'Sri Lanka bank transfers: send your slip to this number. International customers pay by card via Stripe at checkout — no slip needed. We acknowledge receipt within 15 minutes and activate your paid access within 4 business hours of receiving a slip we can match to your payment (Sri Lanka business days; slips sent outside business hours are activated within the first 4 business hours of the next business day).',
            'To stop WhatsApp messages from us, reply STOP at any time.',
          ],
        },
        {
          heading: 'Email',
          paragraphs: [
            'Write to support@platearchitect.com for account help, cancellations, refunds, privacy requests (access, correction or deletion of your data) and anything about these policies. Please write from the email address on your account so we can identify you without asking for extra personal details.',
            'We never ask for your password, full card number, PIN or one-time codes by email or WhatsApp. If anyone does, it is not us — do not share them.',
          ],
        },
        {
          heading: 'Who we are',
          paragraphs: [
            // Owner-default seller block (13 Dec 2026) — LEGAL TO CONFIRM the
            // contracting entity before ads (see Terms, "Who you are
            // contracting with").
            'PlateArchitect is operated by GENIUZLAB LTD. Support is provided from Sri Lanka by Geniuzlab, Sampath, Hanegama, Akuressa. Bank transfers are received by Geniuzlab, Sampath Bank Kirulapona. Card statement: PLATEARCHITECT. WhatsApp +94 72 956 7777 · support@platearchitect.com',
            'Postal address: Geniuzlab, ‘Sampath’, Hanegama, Akuressa, Sri Lanka.',
          ],
        },
        {
          heading: 'Quick answers',
          bullets: [
            'Prices: Founder Annual Rs 14,900 per year (standard Rs 51,800; Founder Year-End Special ends 31 December 2026, 23:59 Colombo time, renewal locked at Rs 14,900 while continuous), Monthly Rs 3,280 per month, Lifetime Rs 68,705 once. See the Terms of Service (/terms).',
            'Refunds: 30-day money-back guarantee from activation on every plan — see the Refund Policy (/refund), or just message us.',
            'Cancel: from your account, or message us on WhatsApp or email before your renewal date; access continues until the end of your paid period.',
            'How plans are checked: the 29 automated checks, thresholds and sources are published at /checks. Medical scope is explained in the Disclaimer (/disclaimer).',
            'Privacy and data deletion: see the Privacy Policy (/privacy), or email support@platearchitect.com.',
          ],
        },
      ]}
    />
  );
}
