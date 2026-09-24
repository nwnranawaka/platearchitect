# CULTURAL ENGINE — Culture as structured data

**Status:** Phase 1 core IMPLEMENTED (`src/lib/culture.ts`, `src/lib/meal-roles.ts`) · Phase 4 grammar templates DESIGNED

## Model
A **CulturePack** is code-defined structured data (no DB schema change in Phase 1):

```ts
interface CulturePack {
  id: 'SRI_LANKA_V1'; country: 'Sri Lanka'; countryCode: 'LK';
  localCountries: string[];          // exact country strings eligible as "local"
  roleRules: SlotRoleRule[];         // hard slot×role matrix
  maxUsesPerRecipePerWeek: number;   // repetition cap
}
```

## Selection semantics (Phase 1)
| cuisinePref | Behavior |
|---|---|
| `local` (default) | **Hard filter**: candidates restricted to `localCountries` of the user's country pack. No pack ⇒ legacy affinity scoring (non-SL markets unchanged). |
| `mixed` | Legacy scoring + per-day cap: at most `MIXED_MAX_INTL_PER_DAY = 1` non-pack meal per day. |
| `western` | Legacy scoring + existing +5 western tilt (unchanged). |

## Meal roles (Phase 1)
`STAPLE · PROTEIN_MAIN · PULSE · VEGETABLE_SIDE · LEAFY_SIDE · CONDIMENT · BREAKFAST_MAIN · SNACK · BEVERAGE · COMPOSITE_MEAL`

Roles are **derived deterministically** from existing recipe data (name + tags; no DB writes):
1. explicit `roles` tag on the recipe (future backfill), else
2. pattern classifier (`meal-roles.ts`): sambol/moju/lunu miris/katta/hodi/mallum-family ⇒ CONDIMENT/LEAFY_SIDE; rice/roti/hoppers/pittu/kiribath/string-hoppers ⇒ STAPLE or composite-plate detection ("&"/"with"/"plate"/"and curry" ⇒ COMPOSITE_MEAL); fruit/short-eat/bun/cutlet/wadei/curd/king-coconut ⇒ SNACK; default per mealType.

## Hard slot×role matrix (v1)
| Role | breakfast | lunch | dinner | snack |
|---|---|---|---|---|
| CONDIMENT | ✗ | ✗ | ✗ | ✗ |
| LEAFY_SIDE / VEGETABLE_SIDE | ✗ | ✗ | ✗ | ✗ |
| BEVERAGE | ✗ | ✗ | ✗ | ✗ |
| STAPLE alone | ✓ | ✗ | ✗ | ✗ |
| BREAKFAST_MAIN | ✓ | borrow-only | borrow-only | ✗ |
| SNACK | ✗ | ✗ | ✗ | ✓ |
| PROTEIN_MAIN / PULSE / COMPOSITE_MEAL | ✓ | ✓ | ✓ | ✗ |

Empty valid pool ⇒ slot omitted or explicit no-candidate state (never a role-invalid borrow). Swap options are exact-slot only.

## Phase 4 (designed)
Culture pack gains **meal grammar templates**: SL lunch = staple + (protein|pulse) + vegetable (+ leafy/condiment optional); several templates per slot, none rigidly mandatory; evidence source: Sri Lankan Food Based Dietary Guidelines (concepts only, no copyrighted text). Composed meals replace single-row plates as pack data matures (Phase 2 entities).
