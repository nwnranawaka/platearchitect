# ADR-0004 — Contradictory data fixed in code; DB edits frozen

Date: 2026-09-24 · Status: ACCEPTED (mitigation) / PENDING (data fix) · Phase: 1

## Context
`s lk-004 Kiribath with Lunu Miris` is tagged `diet='vegetarian'` but contains "Maldive fish (optional)" — selecting it triggers a CRITICAL diet violation at audit. Phase 1 forbids production D1 writes.

## Decision (Phase 1, executed)
Code-level guard in `passesFilters`: for vegetarian profiles, recipes whose name/ingredients match the fish-text scan are excluded pre-selection (mirrors the existing halal text-scan pattern). The row remains usable for omnivore/halal profiles; vegetarians can never receive it; no audit regression possible.

## Decision (deferred, NOT executed)
Data fix requires architect review because it mutates production data:

```sql
-- PROPOSED, NOT RUN — remove optional Maldive fish from the vegetarian kiribath row
UPDATE Recipe SET ingredients = replace(ingredients, ',{"item":"Maldive fish (optional)","amount":"1 tsp"}', '')
WHERE id = 'slk-004';
-- or alternatively re-tag the row: UPDATE Recipe SET diet='omnivore' WHERE id='slk-004';
```
Either change alters plan content for existing users (regeneration would differ) and must ship with the Phase-2 tested-migration process.
