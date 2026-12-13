import LegalShell from '@/components/legal/LegalShell';

export const metadata = {
  title: 'Privacy Policy · PlateArchitect',
  description: 'How PlateArchitect collects, uses and protects your data — health data, WhatsApp and Meta, Stripe, analytics, hosting, separate consents, and your deletion rights.',
};

export default function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      subtitle="We built this product for people who care about what goes into their body. The same care applies to your data. This policy explains exactly what we collect, who processes it for us, and the rights you have over it."
      updated="13 December 2026"
      sections={[
        {
          heading: 'Who we are',
          paragraphs: [
            // Owner-default seller block (13 Dec 2026) — LEGAL TO CONFIRM the
            // contracting entity / data controller before ads.
            'PlateArchitect is operated by GENIUZLAB LTD. Support is provided from Sri Lanka by Geniuzlab, Sampath, Hanegama, Akuressa. Bank transfers are received by Geniuzlab, Sampath Bank Kirulapona. Card statement: PLATEARCHITECT. WhatsApp +94 72 956 7777 · support@platearchitect.com',
            'Postal address: Geniuzlab, ‘Sampath’, Hanegama, Akuressa, Sri Lanka. For data-protection laws such as the EU General Data Protection Regulation (GDPR) and Sri Lanka’s Personal Data Protection Act, we act as the controller of the personal data described in this policy. Contact us about any privacy matter at support@platearchitect.com or on WhatsApp (+94 72 956 7777).',
            'PlateArchitect is for adults aged 18 and over. We do not knowingly collect data from anyone under 18; if you believe a minor has provided data, contact us and we will delete it promptly.',
          ],
        },
        {
          heading: 'What we collect',
          bullets: [
            'Account data: name, email address, and — if you sign in with Google or Facebook — the provider account identifier. From social sign-in we receive only your name, email and that identifier: no contacts, posts or friend lists.',
            'Assessment answers you provide: goal, country and city, dietary preference, allergies, age, sex, weight, height, workout frequency and style, sleep, stress level, menstrual cycle phase (optional), macro preference and available cooking time.',
            'Deep Health Scan answers (all optional): energy patterns, mood and feelings, thermal preference, digestion notes, lifestyle exposures (alcohol, smoking, late screens, processed foods, sun exposure, pollution), diagnosed conditions you choose to share, recovery and vaccination status, and cravings.',
            'Computed nutrition data: your BMR, TDEE, calorie and macro targets, generated meal plans, signal-derived nutrition priorities, check reports, check-ins and progress you log.',
            'Payment metadata: plan, amount, payment status and receipts. Card details are processed by Stripe; we never see or store your full card number. For bank transfers we receive the slip you send us and the sender details your bank shows.',
            'WhatsApp data: if you message us, your phone number and message content (see "WhatsApp and Meta" below).',
            'Technical and analytics data: approximate device/browser type, pages visited and product events, weather for your city (fetched server-side), and local-storage entries needed to keep you signed in (see "Cookies, local storage and analytics").',
          ],
        },
        {
          heading: 'Health data — treated as sensitive',
          paragraphs: [
            'Some assessment and Deep Health Scan answers — weight, allergies, cycle phase, sleep, stress, mood, digestion notes, diagnosed conditions, recovery or vaccination status — are health-related data, treated as a special category under GDPR Article 9 and as sensitive personal data under similar laws. We process it only to personalise your plan and only because you entered it for that purpose. Every Deep Health Scan question is optional: you can skip any question, or the whole scan, and still use the product.',
            'We never sell health data, never use it for advertising, and never share it with anyone beyond the processors listed below who need it to generate, check, host or support your plan.',
          ],
        },
        {
          heading: 'Separate consents — nothing bundled',
          paragraphs: [
            'Accepting the Terms of Service is not consent to everything else. The following are separate, and each can be refused or withdrawn without losing the parts of the service that do not depend on it:',
          ],
          bullets: [
            'Health-data processing: providing optional health answers (for example cycle phase or diagnosed conditions) is your explicit consent to use those answers to personalise your plan. You can withdraw it by deleting those answers or asking us to delete your data.',
            'WhatsApp messages: messaging us on WhatsApp is consent to reply and to send the plan, activation and support messages you asked for. Marketing or reminder messages on WhatsApp are separate — and replying STOP ends WhatsApp messages from us (see below).',
            'Email marketing: product news and offers by email are separate from account, receipt and service emails. Every marketing email has an unsubscribe link; unsubscribing never affects your account or plan.',
            'Analytics and advertising measurement: where the law requires consent for analytics or advertising cookies/pixels, we rely on that consent and you can withdraw it through your browser settings or by contacting us.',
            'Withdrawing consent does not affect processing already carried out, and it never removes your right to the service you paid for — except where the data is essential to provide it (for example, we cannot personalise a plan without the assessment answers it is built from).',
          ],
        },
        {
          heading: 'AI processing — full disclosure',
          paragraphs: [
            'This product is built around artificial intelligence, and we say so plainly. Your assessment and Deep Health Scan answers are sent to our AI engine, which generates your meal plan, and to an AI review pass that checks it alongside the 29 automated checks published at /checks. AI systems are statistical: we cannot guarantee any generated plan is free of errors. Treat every output as general nutrition information, verify it against your own judgment and product labels, and consult a healthcare professional for medical decisions.',
          ],
        },
        {
          heading: 'WhatsApp and Meta',
          paragraphs: [
            'When you message us on WhatsApp (+94 72 956 7777), we receive your phone number and message content through Meta’s WhatsApp Business platform. We use it only to reply, activate your account (for example from a bank-transfer slip), deliver your plan and provide support, and we store the conversation in our systems under the same retention and deletion rules as the rest of this policy. Meta processes WhatsApp message data under its own terms and privacy policy as our messaging provider.',
            'Opt-out: reply STOP and we stop sending WhatsApp messages to you. You can also ask us on WhatsApp or by email to delete your WhatsApp conversation data. Transactional messages you explicitly request after opting out (for example, you message us again for support) are handled as a new conversation you started.',
            'If you reach us through Facebook or Instagram, or sign in with Facebook, Meta likewise processes that interaction under its own policies; we receive only the account or message details described in this policy.',
          ],
        },
        {
          heading: 'Processors we share data with',
          paragraphs: [
            'We use a small set of service providers ("processors") who process data only on our instructions and only for the purpose listed. We do not sell personal data to anyone, ever.',
          ],
          bullets: [
            'Stripe — card payment processing, subscriptions, receipts and refunds (card data stays on Stripe’s PCI-DSS-compliant infrastructure; your statement shows PLATEARCHITECT).',
            'Meta / WhatsApp — WhatsApp Business messaging (+94 72 956 7777), Facebook/Instagram presence and Facebook sign-in, as described above.',
            'Analytics — Google Analytics and, where enabled, Meta advertising measurement, to understand visits, sign-ups and purchases in aggregate. Analytics data is not used to build health profiles and health answers are not sent to advertising platforms.',
            'Hosting and infrastructure — Cloudflare (hosting, database, security and delivery of the app and our WhatsApp automation), which stores account, plan and conversation data on our behalf.',
            'AI model providers — your assessment answers and generated plan content, used solely to generate and check your plan.',
            'Email delivery — our email provider, for account, receipt, service and (only with separate consent) marketing email.',
            'Weather data providers — your city name only, to fetch forecast data. Google — Google sign-in (name, email, provider identifier only).',
          ],
        },
        {
          heading: 'Why we process your data (legal bases)',
          bullets: [
            'Performance of our contract with you — generating and delivering your plan, maintaining your account, activating payments, support.',
            'Your explicit consent — optional health answers, WhatsApp marketing/reminders, email marketing, and analytics/advertising cookies where consent is required. Each consent is separate (see above).',
            'Legitimate interests — product security, fraud and abuse prevention, and aggregate analytics that do not identify you.',
            'Legal obligations — accounting and tax records for payments, including Stripe and bank-transfer records.',
          ],
        },
        {
          heading: 'Cookies, local storage and analytics',
          paragraphs: [
            'The app stores a session/profile identifier in your browser’s local storage to keep you signed in — you can clear it any time in your browser settings, which signs you out. We use Google Analytics to measure visits and product usage, and may use Meta measurement tools to understand whether our advertising works. These tools set their own cookies or identifiers. You can block or delete cookies in your browser settings; the core service still works, though sign-in persistence needs local storage. We do not show third-party advertising inside the product.',
          ],
        },
        {
          heading: 'Retention',
          paragraphs: [
            'We keep your profile, plans, check reports and support/WhatsApp conversations while your account is active, so the product can adapt your plan over time and we can support you. If you ask us to delete your data, we delete it within 30 days, except records we must retain for legal or accounting reasons (for example payment receipts and refund records), which we keep only for that purpose and only as long as the law requires.',
          ],
        },
        {
          heading: 'Your rights — including deletion',
          paragraphs: [
            'Wherever you live, we extend these rights to every user: access a copy of your data, correct inaccuracies, delete your data, restrict or object to processing, data portability, and withdrawal of any consent at any time. Email support@platearchitect.com (from your account email) or message us on WhatsApp (+94 72 956 7777); we respond within 30 days. Deleting your data closes your account and ends paid access, so if you only want to cancel a subscription, say so — cancellation keeps access until the end of your paid period and is covered in the Terms.',
            'If you are in the EU/EEA or another jurisdiction with a data-protection authority, you also have the right to complain to that authority. We would appreciate the chance to fix the problem first — contact us and we will act on it.',
          ],
        },
        {
          heading: 'International transfers',
          paragraphs: [
            'Our processors (including Stripe, Meta, Google, Cloudflare and AI providers) may process data outside Sri Lanka and outside your country. Where that happens, we rely on the provider’s adequacy decisions, standard contractual clauses or equivalent safeguards to keep your data protected.',
          ],
        },
        {
          heading: 'Security',
          paragraphs: [
            'We use encrypted connections, access controls and reputable infrastructure providers, and we never store full card numbers. No system is perfectly secure; if a breach affects your data and the law requires notification, we will notify you and the relevant authority. We will never ask for your password, PIN, full card number or one-time codes by email or WhatsApp.',
          ],
        },
        {
          heading: 'Changes to this policy',
          paragraphs: [
            'If we materially change how we handle your data, we will notify you in the product or by email before the change takes effect. The "last updated" date above always reflects the current version.',
          ],
        },
      ]}
    />
  );
}
