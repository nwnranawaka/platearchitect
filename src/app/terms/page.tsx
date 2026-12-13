import LegalShell from '@/components/legal/LegalShell';

export const metadata = {
  title: 'Terms of Service · PlateArchitect',
  description: 'The agreement between you and PlateArchitect: plans and pricing in Sri Lankan rupees, renewal and cancellation, the Lifetime plan, the 30-day guarantee, and medical scope.',
};

export default function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      subtitle="These terms are the agreement between you and PlateArchitect. We have written them in plain language, with the exact prices and deadlines, because agreements you cannot understand protect nobody."
      updated="13 December 2026"
      sections={[
        {
          heading: 'Who you are contracting with',
          paragraphs: [
            // Owner-default seller block (13 Dec 2026) — LEGAL TO CONFIRM the
            // contracting entity before ads: GENIUZLAB LTD as operator vs the
            // Sri Lanka support / bank-transfer recipient named below.
            'PlateArchitect is operated by GENIUZLAB LTD. Support is provided from Sri Lanka by Geniuzlab, Sampath, Hanegama, Akuressa. Bank transfers are received by Geniuzlab, Sampath Bank Kirulapona. Card statement: PLATEARCHITECT. WhatsApp +94 72 956 7777 · support@platearchitect.com',
            'Our postal address is Geniuzlab, ‘Sampath’, Hanegama, Akuressa, Sri Lanka. In these terms, "we", "us" and "PlateArchitect" mean the operator named above.',
          ],
        },
        {
          heading: 'Eligibility and acceptance',
          paragraphs: [
            'You must be at least 18 years old and able to form a binding contract to use PlateArchitect, create an account, or buy a plan. The service is designed for adults only; do not use it for a child or teenager.',
            'By creating an account, completing the assessment, subscribing, or otherwise using the service, you agree to these terms, the Privacy Policy, the Refund Policy and the Medical & AI Disclaimer. If you do not agree, please do not use the service.',
          ],
        },
        {
          heading: 'What the service is — and is not',
          paragraphs: [
            'PlateArchitect generates personalised 7-day meal plans from your assessment answers, using foods sold in your country, and runs each plan through 29 automated checks before delivery. Exactly what each check tests, its threshold, and the guideline or internal rule it comes from are published on the "How your plan is checked" page (/checks). We do not claim the whole product is certified or endorsed by any guideline body; individual thresholds are sourced check by check.',
            'The service provides general nutrition and wellness information for adults. It is not a medical device and does not provide medical advice, diagnosis or treatment, and using it does not create a doctor–patient or dietitian–patient relationship. See the Medical & AI Disclaimer (/disclaimer), which forms part of these terms.',
          ],
        },
        {
          heading: 'Plans and prices',
          paragraphs: [
            'All prices below are in Sri Lankan rupees (Rs / LKR). If your card is billed in another currency, your bank converts the amount and may add its own fees; the rupee price is the price of the plan.',
          ],
          bullets: [
            'Founder Annual — Rs 14,900 per year. This is a Founder Year-End Special: 71% off the standard annual price of Rs 51,800 per year (you save Rs 36,900). The special ends 31 December 2026 at 23:59 Colombo time (Asia/Colombo). After that time the annual plan is sold at the standard price unless we publish a new offer.',
            'Founder renewal lock: if you buy Founder Annual during the special and keep your subscription continuous, every renewal is also Rs 14,900 per year — the founder price is locked for as long as the subscription stays continuous. If the subscription lapses, is cancelled and later restarted, or a renewal payment fails and is not recovered, the lock ends and any new annual subscription is at the then-current standard price.',
            'Monthly — Rs 3,280 per month, renewing monthly until cancelled.',
            'Lifetime — Rs 68,705 as a single one-time payment. See "The Lifetime plan" below for exactly what "lifetime" means.',
            'Two ways to pay: (1) In Sri Lanka — bank transfer in rupees to Geniuzlab, Sampath Bank Kirulapona (see "Paying by bank transfer" below), or card. (2) International / outside Sri Lanka — card payment processed by Stripe, charged in Sri Lankan rupees (LKR) at the price shown; your bank converts it to your currency and may add its own fees. We never see or store your full card number. Your card statement will show PLATEARCHITECT.',
            'Prices include any taxes we are required to charge on the sale itself. Your bank or card issuer may charge separate currency-conversion or transaction fees, which are not ours.',
          ],
        },
        {
          heading: 'Renewal, cancellation and access until',
          bullets: [
            'Founder Annual and Monthly are subscriptions. They renew automatically at the end of each paid period (each year or each month) at the price stated above — Rs 14,900 per year for a continuous Founder Annual, Rs 3,280 per month for Monthly — using your saved payment method, until you cancel.',
            'You can cancel at any time before the renewal date, from your account or by messaging us on WhatsApp (+94 72 956 7777) or emailing support@platearchitect.com. Cancellation stops the next renewal; it does not cut off the period you have already paid for.',
            'Access until: after cancelling, you keep full access until the end of the paid period (the "access-until" date shown in your account), and then access ends unless you subscribe again. Cancelling a Founder Annual ends the founder renewal lock once the paid period expires.',
            'If a renewal payment fails, we may retry it and will notify you. If it is not recovered, the subscription lapses at the end of the paid period and the founder lock ends.',
            'Refunds are governed by the Refund Policy (/refund), including the 30-day money-back guarantee. Nothing in these terms removes any refund or consumer right you have under applicable law.',
          ],
        },
        {
          heading: '30-day money-back guarantee',
          paragraphs: [
            'Every paid plan — Founder Annual, Monthly and Lifetime — comes with a 30-day money-back guarantee counted from activation (the day your paid access is switched on), not from the day you start a bank transfer. If PlateArchitect is not for you, tell us within those 30 days on WhatsApp (+94 72 956 7777) or at support@platearchitect.com and we will refund the amount you paid for that plan in full. The full rules, including how refunds are paid back, are in the Refund Policy (/refund).',
          ],
        },
        {
          heading: 'Paying by bank transfer (Sri Lanka)',
          bullets: [
            'Bank transfers are received by Geniuzlab, Sampath Bank Kirulapona. Use the account details and reference shown at checkout, and send your transfer slip to us on WhatsApp (+94 72 956 7777) so we can match your payment to your account.',
            'We acknowledge receipt of your slip within 15 minutes, and we activate your paid access within 4 business hours of receiving a slip we can match to your payment. Business hours are Sri Lanka business days; a slip sent outside them is activated within the first 4 business hours of the next business day. Your 30-day guarantee and your paid period start at activation, so processing time never eats into what you paid for.',
            'Deadline rule: if you complete your bank transfer and send us the slip before an offer deadline — for the Founder Year-End Special, before 31 December 2026, 23:59 Colombo time — you get that offer price and the founder renewal lock, even if activation happens after the deadline because of bank or processing time. A transfer first sent after the deadline is at the price then in effect.',
            'If we cannot match a transfer to an account, we will ask you for the missing details on WhatsApp. If a transfer cannot be matched or was sent in error, contact us and we will return it to the sending account.',
          ],
        },
        {
          heading: 'The Lifetime plan — honest definition',
          paragraphs: [
            '"Lifetime" means the product lifetime of PlateArchitect: for as long as we operate the PlateArchitect consumer service, your access does not expire and you never pay again for that access. It is one person’s access to the PlateArchitect service as we operate it; it is not a promise that any particular feature will exist forever, and it does not include separate products we may launch under other names.',
            'If we ever discontinue PlateArchitect, we will give Lifetime members at least 12 months’ notice before shutdown, and where technically feasible, a way to export your plans during that notice period.',
            'Discontinuation refund: if the service is discontinued within 5 years of your Lifetime activation, we refund the unused part of your Rs 68,705 on a pro-rata basis over 5 years — that is, Rs 68,705 × (whole months remaining of the 60 months from activation until the shutdown date ÷ 60). After 5 years from activation, no discontinuation refund is due, but the 12 months’ notice above still applies. The 30-day guarantee also applies to Lifetime from activation, as above.',
          ],
        },
        {
          heading: 'Medical scope — read this',
          bullets: [
            'General information only: plans, targets, signals and coach messages are general nutrition and wellness information for adults. They are not medical advice, diagnosis, treatment or a substitute for care from a qualified healthcare professional who knows your history.',
            'Talk to a doctor or registered dietitian before following a plan if you are pregnant, breastfeeding or planning pregnancy; if you have diabetes, PCOS, high cholesterol, hypertension, thyroid, kidney or liver disease, cancer, an eating-disorder history, or any other medical condition; if you take prescription medication; or if your weight is at an extreme of the healthy range.',
            'Allergies: we scan generated meals for the allergens you declare, including common hidden sources, but no automated scan is infallible. Always read actual product labels and verify ingredients before eating anything in a plan.',
            'If you feel unwell while following any nutrition plan — dizziness, fainting, chest pain, severe fatigue, irregular heartbeat, disordered-eating thoughts or any concerning symptom — stop and contact a healthcare professional. In an emergency, contact your local emergency services.',
            'Give honest assessment answers. Targets are computed from what you enter; false or guessed health information can produce a plan that is wrong for you.',
          ],
        },
        {
          heading: 'AI outputs and accuracy',
          paragraphs: [
            'Meal plans and related content are generated by AI and then run through the 29 automated checks published at /checks, plus an AI review pass. Checks can trigger repairs or regeneration, and the check report travels with your plan — but AI output is statistical and no check suite can guarantee a plan is error-free, complete, or right for your individual medical situation. Verify critical values (especially allergens and portions) before relying on them. We do not guarantee any particular weight, body-composition or health result.',
          ],
        },
        {
          heading: 'Acceptable use',
          bullets: [
            'One human per account. Do not share your login, resell plans, or use the service to provide nutrition services to third parties.',
            'Do not misuse, scrape, probe or attempt to reverse-engineer the service, its AI engine or its check infrastructure, and do not use it in any way that breaks the law.',
            'We may suspend or close accounts that violate these terms. If we close a paid account for a violation, the Refund Policy and your legal rights still apply.',
          ],
        },
        {
          heading: 'Intellectual property',
          paragraphs: [
            'The engine, prompts, check system, design and brand are our intellectual property. Your personal meal plans are yours to use, print and keep for your own use.',
          ],
        },
        {
          heading: 'Limitation of liability',
          paragraphs: [
            'To the maximum extent permitted by law, our total liability arising from or relating to the service is limited to the amount you paid us in the 12 months before the claim (for Lifetime, the amount you paid for the plan). We are not liable for indirect, incidental or consequential loss, or for outcomes arising from medical conditions, allergies, or decisions made without consulting a qualified healthcare professional. Nothing in these terms limits liability that cannot be limited by law, or removes your consumer rights.',
          ],
        },
        {
          heading: 'Changes to these terms and to the service',
          paragraphs: [
            'We may update these terms and the service over time. Material changes apply prospectively and we will give notice in the product or by email before they take effect for existing subscribers. A price change never applies to a period you have already paid for, and a continuous Founder Annual keeps its Rs 14,900 renewal lock as described above. If you do not accept a material change, you may cancel and keep access until the end of your paid period.',
          ],
        },
        {
          heading: 'Contact',
          paragraphs: [
            'Questions about these terms, your plan or a payment: WhatsApp +94 72 956 7777 · support@platearchitect.com. Postal address: Geniuzlab, ‘Sampath’, Hanegama, Akuressa, Sri Lanka. See also the Contact page (/contact).',
          ],
        },
      ]}
    />
  );
}
