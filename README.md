# AI Diet Architect

Audited, weather-aware, NASM-standard 7-day nutrition plans built by AI from
strictly local foods — verified by a 27-gate audit engine before delivery.

Next.js 16 (App Router) · PWA · TypeScript · Tailwind 4 · Prisma · Framer Motion.

## Quick start (local, SQLite — zero setup)

```bash
npm install
npx prisma db push        # create tables (schema defaults to SQLite)
npm run db:seed           # scarcity singleton + 75-recipe database
npm run dev               # http://localhost:3000
```

The funnel works immediately in DEMO mode (simulated Stripe checkout,
template-AI fallback when no AI key is present).

## Production deployment

| Target | Guide |
| --- | --- |
| Cloudflare Workers (OpenNext) | [`docs/deploy-cloudflare.md`](docs/deploy-cloudflare.md) |
| Supabase Postgres database | [`docs/supabase-setup.md`](docs/supabase-setup.md) |

```bash
npm run use:postgres      # swap Prisma to PostgreSQL (Supabase)
npx prisma db push && npm run db:seed
npm run cf:build && npm run cf:deploy
```

## Environment

Copy `.env.example` → `.env`. Everything is optional except `DATABASE_URL`:

- `DATABASE_URL` — SQLite file locally; Supabase **pooler (6543)** in production
- `AI_API_KEY` / `AI_BASE_URL` / `AI_MODEL` — any OpenAI-compatible endpoint
  (falls back to the deterministic template engine when unset)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` — live payments + webhook

## Verify a deployment

```bash
curl https://<host>/api/health   # {"ok":true,"checks":{"database":"ok","recipes":75,...}}
```

Full funnel walk (dev): `bash scripts/verify/verify-v5-surgical.sh`

## Documentation

- `docs/deploy-cloudflare.md` — Workers deployment, secrets, webhook, CI
- `docs/supabase-setup.md` — DB project, schema, pooler URLs, seeds, RLS
- `docs/REACT_NATIVE_EXPO_STRUCTURE.md` — future mobile structure reference
- `worklog.md` — full engineering history of every subsystem

## Pricing model (single source: `src/lib/pricing.ts`)

- $9.99/mo Founding Membership (500 spots, list $29) — locked for life
- $299 one-time Lifetime Founding Architect (100 seats, list $999)
- 7-day money-back guarantee. Legal pages: `/privacy`, `/terms`, `/disclaimer`
