// ─────────────────────────────────────────────────────────────
// OpenNext ↔ Cloudflare adapter config.
// Docs: https://opennext.js.org/cloudflare
// Build:  npx opennextjs-cloudflare build   (npm run cf:build)
// Deploy: npx opennextjs-cloudflare deploy  (npm run cf:deploy)
// ─────────────────────────────────────────────────────────────
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// The app runs on adapter defaults — every Next.js feature it uses
// (route handlers, dynamic pages, metadata) is supported out of the box.
// Optional Cloudflare platform bindings (KV incremental cache, R2,
// dummy tag cache…) can be wired via CloudflareOverrides later, e.g.:
//   defineCloudflareConfig({ enableCacheInterception: true })
export default defineCloudflareConfig();
