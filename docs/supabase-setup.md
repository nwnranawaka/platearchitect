# Supabase Setup — AI Diet Architect

Goal: the app's production database is a Supabase Postgres project. Total
time: ~10 minutes.

## 1. Create the project

1. supabase.com → New project (choose region close to your users; Sri Lanka /
   South Asia → Singapore or Mumbai).
2. Save the DB password somewhere safe.

## 2. Create the schema

SQL Editor → paste **`supabase/schema.sql`** → Run.
Then paste **`supabase/seed.sql`** → Run (scarcity singleton + sanity report).

## 3. Collect the two connection strings

Project Settings → Database → Connection pooling / Connection string:

- **Runtime (DATABASE_URL)** — *Transaction pooler*, port **6543**:

  ```
  postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
  ```

- **Migrations (DIRECT_DATABASE_URL)** — *Direct connection*, port **5432**:

  ```
  postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
  ```

Why two: serverless runtimes (Cloudflare Workers) must not hold open TCP
connections — PgBouncer's transaction pooler multiplexes thousands of
requests over a few connections. `prisma db push`/`migrate` need the direct
URL (DDL doesn't run through PgBouncer in transaction mode).

## 4. Switch Prisma to Postgres

The repo ships both schemas (identical models):

```bash
npm run use:postgres        # cp prisma/schema.postgres.prisma → schema.prisma + generate
npm run use:sqlite          # back to local dev (SQLite) any time
```

`.env` (local machine running the migration):

```
DATABASE_URL="postgresql://…6543…pgbouncer=true&connection_limit=1"
DIRECT_DATABASE_URL="postgresql://…5432…"
```

```bash
npx prisma db push          # applies the Prisma models to Supabase
npm run db:seed             # scarcity singleton + 75-recipe database
```

> `schema.postgres.prisma` declares `directUrl = env("DIRECT_DATABASE_URL")`,
> so BOTH env vars must exist in postgres mode.

## 5. Verify

```bash
curl localhost:3000/api/health
# "database":"ok","recipes":75
```

Then run one full funnel locally against Supabase (`npm run dev`, complete
the 24-step assessment) and check Supabase → Table Editor: `profiles`,
`meal_plans`, `check_ins` fill up.

## 6. Row Level Security (already in schema.sql)

RLS policies assume Supabase **auth.users** (`profiles.user_id`). The current
app talks to Postgres over the direct/pooler connection as table owner, so
RLS does not block the server (service-role style access). If zcode later
enables Supabase Auth and client-side queries, the shipped policies already
enforce owner-only access to profiles/plans/check-ins/photo-logs/payments,
public read for recipes + scarcity.

## 7. Recipes: how the 75 get there

`npm run db:seed` runs `scripts/seed-all.mjs`, which executes every
`scripts/seed-*.js` module (Japan 8-dish set, Sri Lanka 8-dish set, and any
module zcode adds later — drop a new `seed-<country>-recipes.js` file and it
is picked up automatically). Each module is idempotent (name-checked
upserts), so re-running is safe.

## 8. Backups

Supabase Pro includes daily backups. For free tier, export weekly:

```bash
pg_dump "$DIRECT_DATABASE_URL" --no-owner --data-only > backup-$(date +%F).sql
```
