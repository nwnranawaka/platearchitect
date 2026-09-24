-- ═══════════════════════════════════════════════════════════════
-- AI DIET ARCHITECT — Supabase bootstrap seed.
-- Run AFTER schema.sql. Seeds the scarcity singleton so the
-- landing page countdown + founder counters are live immediately.
-- The 75-recipe database is seeded with:  npm run db:seed
-- ═══════════════════════════════════════════════════════════════

insert into public.scarcity_state (id, total_spots, claimed, lifetime_spots, lifetime_claimed)
values ('singleton', 500, 376, 100, 91)
on conflict (id) do nothing;

-- Sanity report
select
  (select count(*) from public.recipes)        as recipes,
  (select claimed    from public.scarcity_state where id='singleton') as monthly_claimed,
  (select lifetime_claimed from public.scarcity_state where id='singleton') as lifetime_claimed;
