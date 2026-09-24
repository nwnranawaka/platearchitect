# ADR-0001 — Meal roles via deterministic classification, not schema change

Date: 2026-09-24 · Status: ACCEPTED · Phase: 1

## Context
The Recipe table has a single `mealType` string and no role concept (forensic audit §5). Gotukola-sambol-class bugs need role semantics. Phase 1 forbids schema migrations.

## Decision
Roles (`STAPLE…COMPOSITE_MEAL`) are **derived in code** (`src/lib/meal-roles.ts`) from existing recipe fields: an optional explicit `roles` tag wins, else a name/tag pattern classifier, plus a small explicit override table for ambiguous rows. No DB writes.

## Consequences
+ Zero-migration, instantly reversible, works identically against production data.
− Classifier accuracy depends on naming; overrides must be curated as the pack grows.
− Phase 2 moves roles to first-class `DishRole`/`RecipeV2.roles` data (ADR-0006); this classifier then becomes the backfill tool, not the runtime source.
