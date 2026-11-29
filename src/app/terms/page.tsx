import LegalShell from '@/components/legal/LegalShell';

export const metadata = {
  title: 'Terms of Service · Plate Architect',
  description: 'The agreement between you and Plate Architect: subscriptions, the lifetime founder plan, refunds, and acceptable use.',
};

export default function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      subtitle="These terms are the agreement between you and Plate Architect. We have written them in plain language because agreements you cannot understand protect nobody."
      updated="September 2026"
      sections={[
        {
          heading: 'Acceptance',
          paragraphs: [
            'By creating a plan, subscribing, or using the application, you agree to these terms. If you do not agree, please do not use the service. You must be at least 18 years old and able to form a binding contract.',
          ],
        },
        {
          heading: 'What the service is',
          paragraphs: [
            'Plate Architect generates personalized 7-day meal plans from your assessment answers using an AI engine built on recognized nutrition standards (WHO dietary guidelines, NASM nutrition coaching and ACSM sports-nutrition principles), then verifies each plan with an automated 29-point audit (including signal-alignment gates) and an independent AI clinical review before delivery.',
            'The service provides general nutrition and wellness information. It is not a medical device and does not provide medical advice, diagnosis or treatment. See the Medical & AI Disclaimer, which forms part of these terms.',
          ],
        },
        {
          heading: 'Subscriptions and billing',
          bullets: [
            'Founder Membership: $9.99 per month (founding price, locked for life for the first 500 members; list price $29/month). Billed monthly in advance through Stripe, auto-renewing until cancelled.',
            'Lifetime Founding Architect: $299 as a single one-time payment (list value $999). Limited to 100 seats. Grants lifetime personal access to the service, including all future modules released while the service operates.',
            'Payments, card storage and receipts are handled by Stripe. We never store your card details.',
            'Prices are in US dollars and exclude any local taxes that may apply to your jurisdiction.',
          ],
        },
        {
          heading: 'Cancellation and refunds',
          bullets: [
            'You can cancel your monthly membership at any time in one tap; access continues until the end of the paid period and renewal stops immediately.',
            '30-day money-back guarantee: if the product is not for you, email legal@aidietarchitect.app within 30 days of your first payment for a full refund, no questions asked — this applies to both the monthly membership and the lifetime plan.',
            'After 30 days, monthly memberships are non-refundable for the current period but can be cancelled for all future periods.',
          ],
        },
        {
          heading: 'The lifetime plan — honest definition',
          paragraphs: [
            '"Lifetime" means for the operational life of the service: as long as Plate Architect exists and serves customers, your access never expires and you never pay again. If we ever have to shut the product down, we will give at least 90 days\' notice and, where technically feasible, export access to your plans.',
          ],
        },
        {
          heading: 'Acceptable use',
          bullets: [
            'One human per account; do not resell or share plans commercially.',
            'Do not misuse, scrape, or attempt to reverse-engineer the AI engine or audit infrastructure.',
            'Provide honest assessment answers — the output is only as good as the input, and false health information can produce unsafe plans.',
          ],
        },
        {
          heading: 'AI outputs and accuracy',
          paragraphs: [
            'You acknowledge that AI-generated content is statistical. We deploy deterministic checks and an independent AI auditor to maximize accuracy and safety, and we publish the audit report with each plan, but the service is provided "as is" without warranty that any plan is error-free, suitable for your specific medical situation, or will produce any particular result. Verify critical values (for example allergen information) before consumption.',
          ],
        },
        {
          heading: 'Limitation of liability',
          paragraphs: [
            'To the maximum extent permitted by law, our aggregate liability arising from or relating to the service is limited to the amount you paid us in the 12 months preceding the claim. We are not liable for indirect, incidental or consequential damages, or for outcomes arising from medical conditions, allergies or decisions made without consulting a qualified healthcare professional.',
          ],
        },
        {
          heading: 'Intellectual property',
          paragraphs: [
            'The engine, prompts, audit system, design and brand are our intellectual property. Your personal meal plans are yours to use, print and keep forever.',
          ],
        },
        {
          heading: 'Changes and termination',
          paragraphs: [
            'We may update these terms with notice in the product; material changes apply prospectively. Founding prices are contractually locked for existing founders even if list prices change. You can stop using the service and delete your data at any time; we can suspend accounts that violate these terms or the law.',
          ],
        },
        {
          heading: 'Contact',
          paragraphs: [
            'Questions about these terms: legal@aidietarchitect.app.',
            'Geniuzlab, 403, 8th Floor, Galle Road, Colombo 03, Sri Lanka.',
          ],
        },
      ]}
    />
  );
}
