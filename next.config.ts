import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Exposes Cloudflare bindings (D1 `DB`, Workers AI `AI`) to `next dev`
// via the OpenNext platform proxy, so local dev and production share
// one code path.
initOpenNextCloudflareForDev();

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
