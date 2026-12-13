import LegalShell from '@/components/legal/LegalShell';

export const metadata = {
  title: 'Refund Policy · PlateArchitect',
  description: 'The 30-day money-back guarantee from activation on every PlateArchitect plan, how to claim it on WhatsApp or email, and how refunds are paid back.',
};

export default function RefundPage() {
  return (
    <LegalShell
      title="Refund Policy"
      subtitle="One simple promise: try PlateArchitect for 30 days from the day your paid access is switched on. If it is not for you, you get your money back in full."
      updated="13 December 2026"
      sections={[
        {
          heading: 'The 30-day money-back guarantee',
          paragraphs: [
            'Every paid plan is covered: Founder Annual (Rs 14,900 per year), Monthly (Rs 3,280 per month) and Lifetime (Rs 68,705 once). If PlateArchitect is not for you, tell us within 30 days of activation and we refund the amount you paid for that plan, in full.',
            '"Activation" is the day your paid access is switched on. For card payments that is normally the day you pay. For bank transfers it is the day we activate your account after receiving your slip — we acknowledge slips within 15 minutes and activate within 4 business hours — so bank processing time never eats into your 30 days.',
            'You do not need to give a reason, complete the plan, or prove anything. One message is enough.',
          ],
        },
        {
          heading: 'How to claim',
          bullets: [
            'WhatsApp: message +94 72 956 7777 with the email address or phone number on your account and the words "refund please".',
            'Email: write to support@platearchitect.com from the email address on your account, with "Refund" in the subject line.',
            'We confirm your claim and the amount back to you on the same channel. If we cannot identify your account from the message, we will ask for the one detail we need — nothing more.',
          ],
        },
        {
          heading: 'How and when you are paid back',
          bullets: [
            'International and card payments are refunded to the same card through Stripe. Once we submit the refund, how fast it appears depends on your bank or card issuer; the card statement descriptor for the original payment is PLATEARCHITECT.',
            'Sri Lanka bank transfers are refunded by bank transfer to an account in your name — we will ask you for those details on WhatsApp or email. We never ask for card numbers, PINs or passwords to process a refund.',
            'When your refund is processed, your paid access ends and any subscription is cancelled so nothing renews. If you claimed under the guarantee, the founder renewal lock ends with the refunded subscription.',
          ],
        },
        {
          heading: 'After the first 30 days',
          bullets: [
            'Subscriptions (Founder Annual and Monthly): you can cancel at any time and keep access until the end of the period you have paid for; the current period is not refunded part-way through, except where the law requires it or we failed to provide the service.',
            'Renewals: if a renewal charge goes through after you cancelled, or you are charged twice for the same period, contact us and we refund the incorrect charge in full — that is our error, not a guarantee claim.',
            'Lifetime: after the 30-day guarantee, the Lifetime payment is not refundable on request, with one exception — if we discontinue PlateArchitect within 5 years of your activation, you receive the pro-rata discontinuation refund described in the Terms of Service (Rs 68,705 × whole months remaining of 60 ÷ 60), with at least 12 months’ notice of shutdown.',
            'If we cannot activate your paid access at all — for example a bank transfer we cannot match to any account — we return your payment in full.',
          ],
        },
        {
          heading: 'Your legal rights',
          paragraphs: [
            'This policy is our promise to you; it does not limit or replace any refund, cancellation or consumer-protection right you have under the law that applies to you. If the law gives you more than this policy, the law wins.',
          ],
        },
        {
          heading: 'Contact',
          paragraphs: [
            'Refund questions: WhatsApp +94 72 956 7777 · support@platearchitect.com. PlateArchitect is operated by GENIUZLAB LTD; support is provided from Sri Lanka by Geniuzlab, ‘Sampath’, Hanegama, Akuressa, Sri Lanka.',
          ],
        },
      ]}
    />
  );
}
