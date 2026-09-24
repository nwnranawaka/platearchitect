# FAMILY ARCHITECT — ONE SHARED MEAL · INDIVIDUAL PORTIONS

**Status:** DESIGNED (Phase 9) · feature-flagged, not implemented

## Conceptual model (additive, behind `family` feature flag)
```
Household (country, city, cuisinePref, cookingTime, budgetMode?)
└─ HouseholdMember (name, age, lifeStage[adult|minor|pregnant|breastfeeding],
                    goal, diet, allergies[], dislikedRecipeIds[], targetsJson,
                    safeMode: bool)
└─ HouseholdPlan (weekStart, culturePackId, planJson)
     └─ SharedMeal (slot, day, components[]: recipeId+role, cookGrams)
          └─ MemberPortion (memberId, perComponentGrams, fractionOfCook)
     └─ FamilyFeedback (memberId, mealRef, verdict, reasonCode)
```

## Core value proposition
Shared Sri Lankan dinner — red rice + chicken curry + dhal + beans + gotukola sambol:
1. `COOK FOR HOUSEHOLD`: total grams per dish (sum of member portions ÷ yield).
2. `MEMBER PORTIONS`: adult members get individually scaled portions from `nasm.computeTargets`; minors get **safe family portions** (no adult deficit logic — Phase 7 rule).
3. Incompatible member needs preserve the shared base and substitute only the necessary component (e.g. allergen swap of one curry), validated by the same slot/role engine.
4. Family feedback (approve/dislike/swap-request) feeds Phase 8 learning per member.

## Safety gates (Phase 7 prerequisites)
minors ⇒ no automated deficit; pregnancy/breastfeeding ⇒ no fat-loss logic; underweight/ED-risk ⇒ maintenance-only safe routing. Do not diagnose; do not produce therapeutic diets from unrestricted AI.

## Reuse map
`nasm.computeTargets` per member · `passesFilters` per member (intersection defines shared-candidate set) · `recipeToMeal` scaling · slot/role + culture validators unchanged · audit engine run per member-portion view.
