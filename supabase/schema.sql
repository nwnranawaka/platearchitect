-- ═══════════════════════════════════════════════════════════════
-- AI DIET ARCHITECT — SUPABASE SCHEMA (PostgreSQL)
-- Global recipes · user profiles · meal plans · subscriptions
-- · scarcity engine. Mirrors prisma/schema.prisma 1:1.
--
-- Usage: supabase db push  (or paste into SQL Editor)
-- ═══════════════════════════════════════════════════════════════

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────
create type public.goal_type        as enum ('fat_loss', 'muscle_gain', 'maintenance');
create type public.diet_type        as enum ('vegan', 'vegetarian', 'pescatarian', 'omnivore', 'halal', 'keto');
create type public.gender_type      as enum ('male', 'female');
create type public.workout_freq     as enum ('sedentary', '1_2', '3_4', '5_6', 'athlete');
create type public.workout_type     as enum ('strength', 'cardio', 'hiit', 'mixed');
create type public.stress_level     as enum ('low', 'moderate', 'high');
create type public.cycle_phase      as enum ('menstrual', 'follicular', 'ovulatory', 'luteal');
create type public.macro_pref       as enum ('balanced', 'high_protein', 'low_carb', 'keto');
create type public.meal_type        as enum ('breakfast', 'lunch', 'dinner', 'snack');
create type public.temp_fit         as enum ('cooling', 'warming', 'any');
create type public.cuisine_cluster  as enum ('asian', 'western', 'african', 'latin_american', 'middle_eastern', 'indian', 'mediterranean');
create type public.payment_provider as enum ('stripe', 'apple_iap', 'google_iap');
create type public.payment_status   as enum ('pending', 'paid', 'failed', 'canceled', 'refunded');

-- ─────────────────────────────────────────────
-- PROFILES — the 15-question NASM assessment
-- ─────────────────────────────────────────────
create table public.profiles (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users(id) on delete cascade,
  -- the 15 answers
  goal            public.goal_type    not null,
  country         text                not null,
  city            text                not null,
  diet            public.diet_type    not null default 'omnivore',
  allergies       text[]              not null default '{}',
  age             int  not null check (age between 14 and 90),
  gender          public.gender_type  not null,
  weight_kg       numeric(5,1) not null check (weight_kg between 30 and 300),
  height_cm       numeric(5,1) not null check (height_cm between 120 and 230),
  workout_freq    public.workout_freq not null,
  workout_type    public.workout_type not null default 'mixed',
  sleep_hours     numeric(3,1) not null check (sleep_hours between 3 and 12),
  stress_level    public.stress_level not null,
  cycle_phase     public.cycle_phase,           -- female only, optional
  macro_pref      public.macro_pref   not null default 'balanced',
  cooking_time    int  not null default 30,      -- minutes per meal
  -- NASM-computed targets (denormalized for fast reads)
  bmr             numeric(7,0),
  tdee            numeric(7,0),
  target_calories numeric(7,0),
  protein_target  int,
  carb_target     int,
  fat_target      int,
  water_target    numeric(3,1),
  -- environment snapshot
  weather         jsonb,                        -- WeatherSnapshot at generation time
  -- billing state
  is_paid         boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index profiles_user_idx    on public.profiles(user_id);
create index profiles_country_idx on public.profiles(country);

-- ─────────────────────────────────────────────
-- GLOBAL RECIPES — massive multi-cuisine database
-- ─────────────────────────────────────────────
create table public.recipes (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  local_name    text,
  country       text not null,
  cuisine       public.cuisine_cluster not null,
  meal_type     public.meal_type not null,
  diet          public.diet_type not null,
  calories      int  not null check (calories between 50 and 2000),
  protein       numeric(5,1) not null,
  carbs         numeric(5,1) not null,
  fat           numeric(5,1) not null,
  fiber         numeric(5,1) not null default 0,
  prep_minutes  int not null default 20,
  ingredients   jsonb not null default '[]'::jsonb,  -- [{"item":"salmon","amount":"150g"}]
  instructions  jsonb not null default '[]'::jsonb,  -- ["step 1", ...]
  tags          text[] not null default '{}',        -- allergens + benefits: nuts, dairy, high_protein…
  emoji         text not null default '🍽️',
  temp_fit      public.temp_fit not null default 'any',
  created_at    timestamptz not null default now()
);
create index recipes_country_idx  on public.recipes(country);
create index recipes_cuisine_idx  on public.recipes(cuisine);
create index recipes_meal_idx     on public.recipes(meal_type);
create index recipes_diet_idx     on public.recipes(diet);
create index recipes_tags_idx     on public.recipes using gin(tags);
-- allergen-safe lookup example (recipes NOT containing nuts):
--   select * from recipes where not tags @> '{nuts}';

-- ─────────────────────────────────────────────
-- MEAL PLANS — AI-generated 7-day plans
-- ─────────────────────────────────────────────
create table public.meal_plans (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  engine        text not null default 'ai',           -- 'ai' | 'database'
  weather_note  text,
  insight       text,
  plan          jsonb not null,                       -- {days:[{day,label,meals[],totals}], targets}
  created_at    timestamptz not null default now(),
  unique (profile_id)
);

-- ─────────────────────────────────────────────
-- PAYMENTS / SUBSCRIPTIONS — Stripe + IAP
-- ─────────────────────────────────────────────
create table public.payments (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  provider      public.payment_provider not null default 'stripe',
  amount_cents  int not null default 500,             -- $5.00 founder price
  currency      text not null default 'usd',
  status        public.payment_status not null default 'pending',
  session_ref   text,                                  -- Stripe checkout session id
  stripe_subscription_id text,
  created_at    timestamptz not null default now(),
  unique (profile_id)
);

-- ─────────────────────────────────────────────
-- SCARCITY ENGINE — founder counter (singleton row)
-- ─────────────────────────────────────────────
create table public.scarcity_state (
  id             text primary key default 'singleton' check (id = 'singleton'),
  total_spots    int not null default 500,
  claimed        int not null default 0,
  campaign_start timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
insert into public.scarcity_state (id, total_spots, claimed)
values ('singleton', 500, 376)
on conflict (id) do nothing;

-- Atomic claim: call after successful payment webhook
create or replace function public.claim_founder_spot()
returns int language plpgsql as $$
declare
  remaining int;
begin
  update public.scarcity_state
     set claimed = least(claimed + 1, total_spots),
         updated_at = now()
   where id = 'singleton'
     and claimed < total_spots;
  select total_spots - claimed into remaining from public.scarcity_state where id = 'singleton';
  return remaining;
end $$;

-- ─────────────────────────────────────────────
-- TRIGGERS
-- ─────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- auto-create profile row on signup (auth.users hook)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, user_id, goal, country, city, diet, age, gender,
    weight_kg, height_cm, workout_freq, workout_type, sleep_hours, stress_level, macro_pref, cooking_time)
  values (gen_random_uuid(), new.id, 'fat_loss', 'United States', 'New York', 'omnivore',
          28, 'male', 75, 175, '3_4', 'mixed', 7, 'moderate', 'balanced', 30)
  on conflict do nothing;
  return new;
end $$;

-- ─────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────
alter table public.profiles       enable row level security;
alter table public.recipes        enable row level security;
alter table public.meal_plans     enable row level security;
alter table public.payments       enable row level security;
alter table public.scarcity_state enable row level security;

create policy "profiles_owner_all" on public.profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "recipes_public_read" on public.recipes
  for select using (true);

create policy "meal_plans_owner_all" on public.meal_plans
  for all using (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
  );

create policy "payments_owner_read" on public.payments
  for select using (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
  );

create policy "scarcity_read" on public.scarcity_state
  for select using (true);

-- ─────────────────────────────────────────────
-- REALTIME (optional): live scarcity counter
-- ─────────────────────────────────────────────
alter publication supabase_realtime add table public.scarcity_state;
