# ADR-0006 — Phase 2 additive V2 schema sketch (DESIGNED, NOT IMPLEMENTED)

Date: 2026-09-24 · Status: PROPOSED · Phase: 2

## Context
Phase 1 proves roles/culture/portions can be validated code-first. Phases 2-5 need first-class entities. Legacy `Recipe` must not be removed.

## Sketch (names indicative; final ADR at implementation)
```
FoodItem(id, canonicalName, englishName, sinhalaName, tamilName, foodGroup, countryRegion,
         rawCookedState, kcalPer100g, proteinPer100g, carbPer100g, fatPer100g, fiberPer100g,
         micronutrientsJson VERIFIED-only, allergensJson, dietaryTagsJson,
         sourceId→FoodSource, sourceVersion, sourceReference, license, verificationStatus)
FoodSource(id, name, publisher, license, url, accessMethod, importDate)
RecipeV2(id, legacyRecipeId?, name, localName, culturePackId, rolesJson, validSlotsJson,
         yieldServings, servingGrams, minServings, maxServings, servingIncrement,
         prepMinutes, instructionsJson, provenanceId, verificationStatus)
RecipeIngredient(recipeV2Id, foodItemId, grams, householdMeasureId?, preparationState?, optional?, yieldFactor?)
PortionUnit(id, name, symbol, conversionJson?)
DishRole(id, name)                      // seeded with the 10 Phase-1 roles
MealTemplate(id, culturePackId, slot, priority, requirementsJson)   // grammar: staple+protein+veg…
MealTemplateRequirement(templateId, role, required, minGrams?, maxGrams?)
CulturePackRecord(id, code, country, rulesJson, version)
SubstitutionEdge(fromFoodItemId, toFoodItemId, ratio, domainJson)
```
Legacy `Recipe` continues to power V1 unchanged; `RecipeV2.legacyRecipeId` links rows for gradual decomposition of the 72 SL plates (Phase 5). Feature flag `NUTRITION_V2` gates any V2 read path. Rollback = flag off; tables inert.

## Risks
Migration discipline (additive-only DDL, local-first apply); per-100g data licensing (Phase 5 gate); double-source-of-truth window — mitigated by V1 remaining authoritative until Phase 16 shadow results prove V2.
