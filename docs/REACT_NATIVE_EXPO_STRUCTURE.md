# AI Diet Architect — React Native (Expo) Folder Structure

> Production-grade Expo (SDK 52+) architecture for the paid-subscription app.
> The Next.js PWA in this repo implements the identical funnel (landing → 15-question onboarding → AI generation → scarcity paywall → dashboard) and shares the same domain logic; this document maps it to a native shell.

```
ai-diet-architect/
├── app/                                 # Expo Router (file-based routing)
│   ├── _layout.tsx                      # Root layout: fonts, ThemeProvider, stripe init, IAP provider
│   ├── index.tsx                        # Landing / routing gate (paid session? → dashboard)
│   ├── onboarding.tsx                   # Host for OnboardingQuestionnaire (15 steps)
│   ├── generating.tsx                   # "Generating Plan…" theater screen
│   ├── paywall.tsx                      # Host for StripePaywall (scarcity counter)
│   ├── dashboard.tsx                    # Paid hub: tabs for plan / macros / weather / recipes
│   └── +not-found.tsx
│
├── src/
│   ├── components/
│   │   ├── onboarding/
│   │   │   ├── OnboardingQuestionnaire.tsx   # 15-step wizard (state machine, identical logic to web)
│   │   │   ├── steps/                        # One component per question
│   │   │   │   ├── GoalStep.tsx              # Q1  fat loss / muscle gain / maintenance
│   │   │   │   ├── CountryStep.tsx           # Q2  country picker (46 countries + flags)
│   │   │   │   ├── CityStep.tsx              # Q3  city input with suggestion
│   │   │   │   ├── WeatherSyncStep.tsx       # Q4  live weather preview (Open-Meteo)
│   │   │   │   ├── DietStep.tsx              # Q5  vegan / vegetarian / omnivore / halal / keto
│   │   │   │   ├── AllergiesStep.tsx         # Q6  multi-select allergen chips
│   │   │   │   ├── AgeStep.tsx               # Q7
│   │   │   │   ├── GenderStep.tsx            # Q8
│   │   │   │   ├── BodyMetricsStep.tsx       # Q9  weight & height
│   │   │   │   ├── WorkoutFreqStep.tsx       # Q10 NASM activity scale
│   │   │   │   ├── WorkoutTypeStep.tsx       # Q11 strength / cardio / HIIT / mixed
│   │   │   │   ├── SleepStep.tsx             # Q12 hours slider
│   │   │   │   ├── StressStep.tsx            # Q13
│   │   │   │   ├── CyclePhaseStep.tsx        # Q14 female-only, hormone syncing
│   │   │   │   ├── MacroPrefStep.tsx         # Q15-a balanced / high-protein / low-carb / keto
│   │   │   │   └── CookingTimeStep.tsx       # Q15-b minutes per meal
│   │   │   └── ProgressHeader.tsx            # gold gradient progress bar "Question X / 15"
│   │   ├── paywall/
│   │   │   ├── StripePaywall.tsx             # scarcity paywall (dynamic counter, blur reveal)
│   │   │   ├── ScarcityCounter.tsx           # animated spots-left ticker (polls /api/scarcity)
│   │   │   ├── PlanPreview.tsx               # locked Day-1 teaser card
│   │   │   └── AppleGooglePayBadge.tsx
│   │   ├── dashboard/
│   │   │   ├── DayCarousel.tsx               # 7-day swipable cards (react-native-pager-view)
│   │   │   ├── MealCard.tsx                  # food photo, macros, "why" note → RecipeModal
│   │   │   ├── RecipeModal.tsx               # ingredients + chef steps
│   │   │   ├── MacroTracker.tsx              # animated rings vs NASM targets
│   │   │   ├── WeatherFoodPanel.tsx          # today's cooling/warming picks
│   │   │   └── WaterTracker.tsx
│   │   ├── ui/                               # God Mode primitives (Black/Gold/Cyan tokens)
│   │   │   ├── GodButton.tsx  GodCard.tsx  GodOption.tsx  GodProgress.tsx
│   │   │   └── GoldText.tsx   Shimmer.tsx    PulseGlow.tsx
│   │   └── common/                           # WeatherChip, FlagAvatar, EmptyState, ErrorBoundary
│   │
│   ├── lib/
│   │   ├── nasm.ts                    # ← SHARED WITH WEB: BMR/TDEE/macro engine (copy of src/lib/nasm.ts)
│   │   ├── ai-engine.ts               # ← SHARED: prompt builders (system + 15-answer user prompt)
│   │   ├── types.ts                   # ← SHARED: OnboardingAnswers, PlanResult, Meal, WeatherSnapshot
│   │   ├── countries.ts               # ← SHARED: 46-country dataset + allergens
│   │   ├── food-images.ts             # keyword → food photography map
│   │   ├── weather.ts                 # Open-Meteo client (free, keyless)
│   │   ├── supabase.ts                # Supabase client (profiles, recipes, plans)
│   │   ├── analytics.ts               # funnel events: onboard_start, step_N, paywall_view, purchase
│   │   └── haptics.ts                 # selection haptics per answer (endowment effect)
│   │
│   ├── services/
│   │   ├── payments.ts               # Stripe: create checkout (web fallback) + RevenueCat IAP wrappers
│   │   ├── planService.ts            # POST /api/generate-plan, GET /api/plan, local caching
│   │   ├── profileService.ts         # POST /api/profile (15 answers → targets)
│   │   └── scarcityService.ts        # GET /api/scarcity polling (20s) + realtime channel
│   │
│   ├── store/
│   │   ├── useAppStore.ts            # zustand: view state, profile, plan, weather (MMKV-persisted)
│   │   └── usePaymentStore.ts        # subscription status, founder-locked flag
│   │
│   ├── hooks/
│   │   ├── useOnboarding.ts          # 15-answer state machine + validation per step
│   │   ├── useWeather.ts             # react-query wrapper for live weather
│   │   ├── usePlan.ts                # plan fetch + regenerate mutation
│   │   └── useScarcity.ts            # spots-left polling + optimistic decay
│   │
│   └── theme/
│       ├── tokens.ts                 # INK #050507 · GOLD #D4AF37/#F5C84C · CYBER #00E5FF
│       ├── typography.ts             # Space Grotesk (display) · Inter (body)
│       └── motion.ts                 # framer-motion → react-native-reanimated presets
│
├── assets/
│   ├── images/                       # splash, icon, adaptive-icon, food photos
│   └── lottie/                       # generating-orb.json (AI theater animation)
│
├── supabase/schema.sql               # ← SHARED: full DB schema (this repo)
├── app.config.ts                     # app id, entitlements (Apple Pay, HealthKit optional)
├── eas.json                          # build profiles: dev / preview / production
└── package.json
```

## Key dependencies
| Concern | Package |
|---|---|
| Routing | `expo-router` |
| State | `zustand` + `react-native-mmkv` (persist) |
| Swipeable days | `react-native-pager-view` (or `react-native-reanimated` gestures) |
| Payments | `@stripe/stripe-react-native` (web: hosted Checkout) · `react-native-purchases` (RevenueCat for Apple/Google IAP — required by App Store rules for digital subs) |
| Animations | `react-native-reanimated` + `lottie-react-native` |
| Server | Same Next.js API routes (`/api/profile`, `/api/generate-plan`, `/api/plan`, `/api/checkout`, `/api/scarcity`) |

## Conversion funnel parity (web ⇄ native)
1. **Landing** — hero + founder-price anchor → `index.tsx`
2. **15-Question Onboarding** — `OnboardingQuestionnaire.tsx` + `useOnboarding` (same NASM engine)
3. **Generating theater** — `generating.tsx` (Lottie orb + phase list)
4. **Scarcity Paywall** — `StripePaywall.tsx` (server-authoritative counter; IAP on stores, Stripe on web)
5. **Dashboard** — `dashboard.tsx` (day carousel, macro rings, weather picks, recipe modals)
