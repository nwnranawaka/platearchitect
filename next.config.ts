import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Exposes Cloudflare bindings (D1 `DB`, Workers AI `AI`) to `next dev`
// via the OpenNext platform proxy, so local dev and production share
// one code path.
//
// AUDIT 2026-11: skipped when OPENNEXT_DISABLE_DEV_BINDINGS=1. The dev
// bindings session requires an authenticated Cloudflare context; on
// machines where the wrangler token cannot access the deploy account,
// this unhandled rejection aborts `next build` — production builds
// never need dev bindings. Run cf:build with the flag set (documented
// in FOUNDER_CAMPAIGN_ACTIVATION_GUIDE.md) or re-auth wrangler.
if (process.env.OPENNEXT_DISABLE_DEV_BINDINGS !== "1") {
  try {
    initOpenNextCloudflareForDev();
  } catch (e) {
    console.warn("[next.config] dev bindings unavailable — continuing without them:", (e as Error)?.message?.slice(0, 140));
  }
}

const nextConfig: NextConfig = {
  // `standalone` powers the local Node production start
  // (`npm run build && npm start`). The Cloudflare Workers build
  // (`npm run cf:build`) leaves this unset — the OpenNext adapter
  // produces its own worker bundle and standalone is not needed.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
