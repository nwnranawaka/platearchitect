import LegalShell from '@/components/legal/LegalShell';

export const metadata = {
  title: 'Privacy Policy · Plate Architect',
  description: 'How Plate Architect collects, uses and protects your data — including health data and AI processing disclosures.',
};

export default function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      subtitle="We built this product for people who care about what goes into their body. The same care applies to your data. This policy explains exactly what we collect, why, and the rights you have over it."
      updated="November 2026"
      sections={[
        {
          heading: 'Who we are',
          paragraphs: [
            'Plate Architect ("we", "us") operates this application and website. PlateArchitect is a product of Geniuzlab, Sri Lanka. Business address: Geniuzlab, "Sampath", Hanegama, Akuressa. For the purposes of the EU General Data Protection Regulation (GDPR) and similar laws, we act as the data controller of the personal data described in this policy. You can reach us at legal@aidietarchitect.app for any privacy matter.',
          ],
        },
        {
          heading: 'Social sign-in',
          paragraphs: [
            'If you sign in with Google or Facebook, we receive your name, email address and a provider account identifier — nothing else from that account (no contacts, posts or friend lists). We use it solely to link your plan to your sign-in, keep you signed in, and send the emails you requested. You can disconnect at any time through your provider or by contacting us.',
          ],
        },
        {
          heading: 'WhatsApp messaging and support',
          paragraphs: [
            'When a customer messages the business on WhatsApp (+94 72 956 7777), we receive their phone number and message content, use it only to reply and deliver their plan or support, and store it in our WhatsApp automation system (hosted on Cloudflare) under the same retention and deletion rules as the rest of this policy.',
            'Opt-out: replying STOP ends WhatsApp messages.',
          ],
        },
        {
          heading: 'What we collect',
          bullets: [
            'Assessment answers you provide: goal, country and city, dietary preference, allergies, age, sex, weight, height, workout frequency and style, sleep, stress level, menstrual cycle phase (optional), macro preference and available cooking time.',
            'Deep Health Scan answers (all optional): energy patterns, mood and feelings, thermal preference (running hot or cold), digestion notes, lifestyle exposures (alcohol, smoking, late screens, processed foods, sun exposure, pollution), diagnosed conditions you choose to share, recovery and vaccination status, and cravings.',
            'Computed nutrition data: your BMR, TDEE, calorie and macro targets, generated meal plans, your signal-derived nutrition strategy, and their AI audit reports.',
            'Account and billing metadata: a randomly generated profile identifier and payment status. Card details are processed by Stripe; we never see or store your full card number.',
            'Technical data: weather for your city (fetched server-side), approximate device/browser type, and local storage entries needed to keep you signed in.',
          ],
        },
        {
          heading: 'Health data — special category',
          paragraphs: [
            'Some assessment and Deep Health Scan answers (weight, allergies, menstrual cycle phase, sleep, stress, mood, digestive notes, diagnosed conditions, recovery or vaccination status) can constitute health-related data. Under GDPR Article 9 this is treated as a special category of personal data. We process it only because you explicitly enter it to make your meal plan personal, and only for that purpose. Every scan question is optional — you can skip any question (or the entire scan) and still use the product. We never sell this data, never use it for advertising, and never share it with third parties beyond the AI providers that process your plan generation and audit.',
          ],
        },
        {
          heading: 'AI processing — full disclosure',
          paragraphs: [
            'This product is built around artificial intelligence, and we say so plainly. Your assessment and Deep Health Scan answers are sent to our AI engine, which generates your meal plan, and to an independent AI auditor that verifies the plan before delivery. AI systems are statistical by nature: although we run automated verification (29 accuracy, safety and signal-alignment checks plus an AI clinical review), we cannot guarantee that any generated plan is free of errors. Treat every output as general nutrition information, verify it against your own judgment, and consult a healthcare professional for medical decisions.',
          ],
        },
        {
          heading: 'Why we process your data (legal bases)',
          bullets: [
            'Performance of our contract with you — generating and delivering your plan, maintaining your account.',
            'Your explicit consent — processing optional health-related answers such as cycle phase.',
            'Legitimate interests — product security, abuse prevention, and aggregate analytics that never identify you.',
            'Legal obligations — accounting and tax rules for payments handled by Stripe.',
          ],
        },
        {
          heading: 'What we do NOT do',
          bullets: [
            'We do not sell your personal data to anyone, ever.',
            'We do not show third-party advertising inside the product.',
            'We do not require you to create a password; your session is tied to a local profile identifier.',
          ],
        },
        {
          heading: 'Processors we share data with',
          bullets: [
            'Stripe — payment processing (card data is handled entirely on Stripe\'s PCI-DSS-compliant infrastructure).',
            'AI model providers — your assessment answers and generated plan content, used solely to generate and audit your plan.',
            'Weather data providers — your city name only, to fetch forecast data.',
          ],
        },
        {
          heading: 'Retention',
          paragraphs: [
            'We keep your profile, plan and audit report while your account is active so the product can adapt your plan over time. If you ask us to delete your data, we remove it within 30 days, except records we must retain for legal or accounting reasons (e.g., payment receipts).',
          ],
        },
        {
          heading: 'Your rights',
          paragraphs: [
            'Wherever you live, we extend the following rights to every user: access a copy of your data, correct inaccuracies, delete your data, restrict or object to processing, data portability, and withdrawal of consent at any time. Email legal@aidietarchitect.app and we will respond within 30 days. If you are in the EU/EEA, you also have the right to complain to your national data protection authority.',
          ],
        },
        {
          heading: 'International transfers',
          paragraphs: [
            'Our AI and payment providers may process data outside your country. Where that happens, we rely on the provider\'s adequacy decisions or standard contractual clauses to keep your data protected to European standards.',
          ],
        },
        {
          heading: 'Children',
          paragraphs: [
            'Plate Architect is intended for adults 18 years and older. We do not knowingly collect data from minors; if you believe a minor has provided data, contact us and we will delete it promptly.',
          ],
        },
        {
          heading: 'Cookies and local storage',
          paragraphs: [
            'We use no tracking or advertising cookies. The app stores a profile identifier in your browser\'s local storage purely to keep you signed in — you can clear it any time via your browser settings or the "Start over" button.',
          ],
        },
        {
          heading: 'Changes to this policy',
          paragraphs: [
            'If we materially change how we handle your data, we will notify you in the product before the change takes effect. The "last updated" date above always reflects the current version.',
          ],
        },
        {
          heading: 'Additional Details',
          paragraphs: [
            'Founder Annual Rs 14,900 per year (71% off the standard Rs 51,800), Lifetime Rs 68,705 once, Monthly Rs 3,280. Offer ends 31 December 2026.',
          ],
        },
      ]}
    />
  );
}
