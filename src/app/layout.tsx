import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
// AUDIT 2026-11 follow-up: toast() is called via sonner in page.tsx,
// Dashboard, SmartPlate and FamilyKitchen — the Sonner viewport must be
// mounted HERE or every toast is silently dropped. (The Radix ui/toaster
// had zero callers; ui/toast stays available but unmounted.)
import { Toaster } from "sonner";
import PwaRegister from "@/components/ai-diet/PwaRegister";
import { AUDIT_GATE_COUNT } from "@/lib/audit-meta";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const SITE_URL = 'https://platearchitect.com';
const SITE_NAME = 'Plate Architect';
const TITLE = 'PlateArchitect — 7-Day Meal Plans From Your Local Foods, Checked 29 Ways';
const DESCRIPTION =
  'Answer 24 questions and get a 7-day meal plan built from foods actually sold in your country — synced to live weather and your energy, mood and recovery signals, then run through 29 published automated checks before you see it. Founder Annual Rs 14,900 per year (71% off the standard Rs 51,800), Lifetime Rs 68,705 once, Monthly Rs 3,280. Founder Year-End Special ends 31 December 2026, 23:59 Colombo time.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: `%s — ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'AI diet plan', 'AI meal planner', 'personalized meal plan', '7-day meal plan',
    'macro tracker', 'checked meal plan', 'local foods meal plan', 'Sri Lanka meal plan',
    'weather-synced nutrition', 'meal plan app', 'AI nutrition coach',
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  manifest: '/manifest.webmanifest',
  alternates: { canonical: '/', languages: { en: '/', 'si-LK': '/lk' } },
  verification: {
    // search-engine ownership tokens (set via env or wrangler vars; omitted when unset)
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
    other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_VERIFICATION ?? '' },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
    shortcut: '/icons/favicon-48.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Plate Architect',
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'Plate Architect — AI-audited meal plans from your local foods',
    description:
      "AI meal plans from foods actually sold in your country — weather-synced and run through 29 published automated checks before you see a single meal. Founder Annual Rs 14,900/year, renewal locked while continuous; special ends 31 December 2026, 23:59 Colombo time.",
    locale: 'en_US',
    images: [
      {
        url: '/og-banner.jpg',
        width: 1200,
        height: 630,
        alt: 'Plate Architect — AI-audited 7-day meal plans from your local foods',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Plate Architect — AI-audited meal plans from your local foods',
    description:
      "7-day plans from your country's foods, weather-synced and run through 29 published automated checks before delivery. Founder Annual Rs 14,900/year until 31 December 2026, 23:59 Colombo time.",
    images: ['/og-banner.jpg'],
  },
  category: 'health',
};

/** Structured data — rich-result eligible (app offers + org + site). */
const JSON_LD = JSON.stringify([
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Web',
    url: SITE_URL,
    description: DESCRIPTION,
    inLanguage: 'en',
    offers: [
      {
        '@type': 'Offer',
        name: 'Founder Annual',
        price: '14900',
        priceCurrency: 'LKR',
        category: 'annual subscription',
        description: 'Rs 14,900 per year (71% off the standard Rs 51,800 per year); renewal locked at Rs 14,900 while the subscription stays continuous. Founder Year-End Special ends 31 December 2026, 23:59 Colombo time. 30-day money-back guarantee from activation.',
        url: `${SITE_URL}/#pricing`,
      },
      {
        '@type': 'Offer',
        name: 'Monthly',
        price: '3280',
        priceCurrency: 'LKR',
        category: 'monthly subscription',
        description: 'Rs 3,280 per month, renewing monthly until cancelled. 30-day money-back guarantee from activation.',
        url: `${SITE_URL}/#pricing`,
      },
      {
        '@type': 'Offer',
        name: 'Lifetime',
        price: '68705',
        priceCurrency: 'LKR',
        category: 'one-time',
        description: 'Rs 68,705 once for the product lifetime of PlateArchitect. 30-day money-back guarantee from activation.',
        url: `${SITE_URL}/#pricing`,
      },
    ],
    featureList: [
      '7-day AI meal plans from local foods',
      `${AUDIT_GATE_COUNT} published automated checks + AI review (see /checks)`,
      'Live weather-synced food picks',
      '8-signal Deep Health Scan',
      'Meal swap with automatic re-audit',
      'Daily coach, streaks and macro tracker',
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon-512.png`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
  },
]);

export const viewport: Viewport = {
  themeColor: "#07180F",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-DG95H2KE8Y";

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="facebook-domain-verification" content="tdt8aq9g1whjkxx9j0q9a2ckinh4dx" />
        <Script
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        />
        <Script
          id="google-analytics"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_ID}', {
                page_path: window.location.pathname,
              });
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON_LD }}
        />
        {children}
        {/* Seller-identity footer — server-rendered on every page.
            Owner-default seller block (13 Dec 2026) — LEGAL TO CONFIRM the
            contracting entity (GENIUZLAB LTD as operator vs the Sri Lanka
            support / bank-transfer recipient) before ads. */}
        <footer className="border-t border-white/10 bg-[#07180F] px-4 py-8 text-center text-xs leading-relaxed text-white/55">
          <p className="mx-auto max-w-3xl">
            PlateArchitect is operated by GENIUZLAB LTD. Support is provided from Sri Lanka by
            Geniuzlab, Sampath, Hanegama, Akuressa. Sri Lanka bank transfers are received by Geniuzlab,
            Sampath Bank Kirulapona. International card payments are processed by Stripe.
            Card statement: PLATEARCHITECT. WhatsApp{' '}
            <a href="https://wa.me/94729567777" className="underline underline-offset-2 hover:text-white">+94 72 956 7777</a>
            {' · '}
            <a href="mailto:support@platearchitect.com" className="underline underline-offset-2 hover:text-white">support@platearchitect.com</a>
          </p>
          <p className="mt-2 text-white/40">Geniuzlab, ‘Sampath’, Hanegama, Akuressa, Sri Lanka</p>
          <nav aria-label="Legal" className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href="/terms" className="underline-offset-2 hover:text-white hover:underline">Terms</Link>
            <Link href="/privacy" className="underline-offset-2 hover:text-white hover:underline">Privacy</Link>
            <Link href="/refund" className="underline-offset-2 hover:text-white hover:underline">Refund</Link>
            <Link href="/contact" className="underline-offset-2 hover:text-white hover:underline">Contact</Link>
            <Link href="/disclaimer" className="underline-offset-2 hover:text-white hover:underline">Disclaimer</Link>
            <Link href="/checks" className="underline-offset-2 hover:text-white hover:underline">How your plan is checked</Link>
          </nav>
          <p className="mx-auto mt-4 max-w-3xl text-white/35">
            Meal plans are AI-generated general nutrition information for adults 18+, not medical
            advice, diagnosis or treatment. Founder Annual Rs 14,900/year (standard Rs 51,800),
            Monthly Rs 3,280/month, Lifetime Rs 68,705 once — Founder Year-End Special ends
            31 December 2026, 23:59 Colombo time. 30-day money-back guarantee from activation.
          </p>
        </footer>
        <PwaRegister />
        <Toaster richColors position="top-right" theme="dark" />
      </body>
    </html>
  );
}
