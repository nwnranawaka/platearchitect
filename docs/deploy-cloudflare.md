# Deploy AI Diet Architect → Cloudflare Workers

The adapter of record is **@opennextjs/cloudflare**. This deployment is
**self-contained on Cloudflare**: data lives in **D1** (binding `DB`) and AI
runs on **Workers AI** (binding `AI`) — no Supabase, no external AI key
needed to go live. Everything below is already wired in this repo.

## 0. Prerequisites

- Cloudflare account (free tier works; paid $5/mo Workers plan recommended
  for CPU headroom — the AI pipeline is I/O-bound).
- Node 20+.
- `npx wrangler login` once.

## 1. Local sanity build (before first deploy)

```bash
npm install            # also runs prisma generate (sqlite + driverAdapters)
npx tsc --noEmit       # type check
npm run cf:build       # OpenNext build → .open-next/
```

Windows note: OpenNext's bundler uses `symlinkSync`, which needs
admin/Developer-Mode privileges. `scripts/patch-opennext-windows-symlink.mjs`
patches it to junctions/copies — run it once after every
`npm install` that refreshes `@opennextjs/aws`, then `npm run cf:build`.

## 2. Database — Cloudflare D1 (binding `DB`)

Created once with:

```bash
npx wrangler d1 create ai-diet-architect-db   # → database_id goes into wrangler.jsonc
```

Schema + seed live in versioned SQL (Prisma is the generator):

```bash
# regenerate DDL after any prisma/schema.prisma change
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma/d1-schema.sql

# apply (remote = production, drop the flag for local dev parity)
npx wrangler d1 execute ai-diet-architect-db --remote --file=prisma/d1-schema.sql -y
npx wrangler d1 execute ai-diet-architect-db --remote --file=prisma/d1-seed.sql -y
```

Seeding (75 recipes + scarcity singleton): the classic seeders run against
local SQLite via Prisma, then dump to D1 SQL:

```bash
set DATABASE_URL=file:./db/custom.db
npx prisma db push
npx -y tsx scripts/seed/seed.ts          # 59 global recipes + scarcity
node scripts/seed-japan-recipes.js       # +8
node scripts/seed-sri-lanka-recipes.js   # +8  → 75 total
node scripts/dump-d1-seed.mjs            # writes prisma/d1-seed.sql
```

`src/lib/db.ts` resolves Prisma through the official `@prisma/adapter-d1`
driver adapter against the binding — keep `previewFeatures =
["driverAdapters"]` in prisma/schema.prisma and keep `@prisma/adapter-d1`
version-locked to the installed `prisma` version.

## 3. AI — Workers AI binding (keyless)

`wrangler.jsonc` carries `[ai] binding = "AI"` plus model vars:

- `AI_MODEL` = `@cf/zai-org/glm-5.3` (plan generation + audit)
- `AI_VISION_MODEL` = `@cf/meta/llama-3.2-11b-vision-instruct` (photo log;
  its Meta community license was accepted on this account on 2026-09-07)

`src/lib/ai-client.ts` tries, in order: Workers AI binding → `AI_API_KEY`
(+`AI_BASE_URL`) OpenAI-compatible endpoint → z-ai SDK → deterministic
template engine. The app never hard-fails on AI. Free allocation is
10k neurons/day; monitor usage in the Cloudflare dashboard.

## 4. Stripe — flipping the paywall live

**STATUS: DONE — flipped live 2026-09-08.** Keys are set as Workers secrets; webhook endpoint
is registered in Stripe (GENIUZLAB LTD) against /api/stripe/webhook with the three
events below and verified live (checkout mints cs_live_ sessions, unsigned webhooks
rejected 400). Checkout additionally fails closed (502) if session minting fails in
live mode — demo simulation only runs with no key configured.


Without Stripe keys the paywall runs **demo checkout** (instant paid +
atomic seat claim) so the funnel is fully testable. To take real money:

1. `npx wrangler secret put STRIPE_SECRET_KEY` (sk_live_… or sk_test_…)
   → checkout switches to hosted Stripe automatically (card + Link /
   Apple Pay / Google Pay). Prices are created inline ($9.99/mo sub,
   $299 one-time) via `price_data` — no dashboard price setup needed.
2. Stripe Dashboard → Developers → Webhooks → Add endpoint:
   `https://<worker-domain>/api/stripe/webhook`, events:
   `checkout.session.completed`, `invoice.paid`,
   `customer.subscription.deleted`.
3. `npx wrangler secret put STRIPE_WEBHOOK_SECRET` (whsec_…).

The webhook verifies Stripe's HMAC signature (constant-time, zero SDK),
marks the profile paid, stamps the Payment row, and atomically claims the
correct scarcity counter (monthly spot vs lifetime seat). It fails closed
(503) when no secret is configured.

## 5. Deploy

```bash
npm run cf:deploy          # → https://ai-diet-architect.<subdomain>.workers.dev
```

Verify:

```bash
curl https://<deploy-url>/api/health
# expect: {"ok":true,"checks":{"database":"ok","recipes":75,"ai":{"provider":"workers-ai-binding"...},"stripe":"demo|live"}}
```

Then walk the funnel once on the deployed URL (24 steps → paywall →
checkout → dashboard). The AI upgrade lands 40–90 s after the audited
baseline — pollers should treat that latency as normal.

## 6. Custom domain

Point the domain's DNS to Cloudflare → in `wrangler.jsonc` uncomment the
`routes` block with your domain → `npm run cf:deploy`. TLS is automatic.

## 7. CI deploy (optional)

```yaml
# .github/workflows/deploy.yml
on: { push: { branches: [main] } }
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: npm run cf:build
      - run: npx wrangler deploy
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `/api/health` 503, database error | D1 binding missing / schema not applied — re-run §2 SQL on `--remote`. |
| `ai.provider` reports template-only | Workers AI binding absent or model deprecated — check `wrangler.jsonc` vars; try `@cf/zai-org/glm-5.3-flash`. |
| Neuron 429s during generation | Free-tier rate; the engine retries with backoff, or switch `AI_MODEL` to a flash variant. |
| Stripe demo page says demo despite live key | Secret not visible to the Worker — `wrangler secret put` again, redeploy. |
| Webhook 400 | Signing secret mismatch / old `whsec` from test mode. |
| Build fails with `EPERM ... symlink` (Windows) | Run `node scripts/patch-opennext-windows-symlink.mjs`, rebuild. |
| Prisma engine errors at build | Keep `driverAdapters` preview feature + `@prisma/adapter-d1` at the same version as `prisma`. |
