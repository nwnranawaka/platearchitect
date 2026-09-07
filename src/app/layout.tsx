import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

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

export const metadata: Metadata = {
  title: "AI Diet Architect — AI-Audited 7-Day Meal Plans",
  description:
    "Answer 24 questions — including our 8-signal Deep Health Scan. Get a NASM-standard 7-day meal plan built from strictly local foods, fused with live weather, your energy dips, mood and recovery status — verified by a 27-point AI audit before delivery. Founder price $9.99/mo or a $299 lifetime seat.",
  keywords: ["AI diet plan", "meal planner", "NASM nutrition", "macro tracker", "local foods", "personalized diet"],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "AI Diet Architect — audited before you see it",
    description: "AI meal plans from strictly local foods, fused with your Deep Health Scan signals, verified by a 27-point audit + independent AI review. Founder pricing locked for life.",
    siteName: "AI Diet Architect",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#050507",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} antialiased`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
