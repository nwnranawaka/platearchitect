# TEST MATRIX

**LAST RUN (2026-09-24): 41/41 PASS · 0 fail · duration 2.1s**

**Framework:** Node built-in `node:test` (`node --experimental-transform-types --test tests/`) — zero new dependencies, Workers-independent pure-logic tests over the REAL `src/lib` generator code (infra boundary stubbed; method identical to the forensic audit's runtime harness).

Run: `npm test` (also verified: `tsc --noEmit` clean, `eslint src` clean, `cf:build` exit 0 — local build only)

## Golden regression cases (MANDATORY, permanent)
| Case | Requirement (source: migration brief) | Test file | Status |
|---|---|---|---|
| 1 | SL LOCAL user cannot receive Ceviche Clásico (or any non-pack dish) | `tests/case-01-local-culture.test.mjs` | UNIT_TESTED (4 tests) |
| 2 | Gotukola sambol cannot be a standalone snack | `tests/case-02-03-roles.test.mjs` | UNIT_TESTED (3 tests) |
| 3 | Condiment cannot be a standalone meal (any slot) | `tests/case-02-03-roles.test.mjs` | UNIT_TESTED (4 tests) |
| 4 | Snack swap never returns a lunch/dinner recipe | `tests/case-04-snack-swap.test.mjs` | UNIT_TESTED (3 tests) |
| 5 | Every displayed meal has valid (non-blank) portion quantities | `tests/case-05-portions-present.test.mjs` | UNIT_TESTED |
| 6 | Displayed quantities reconcile with displayed nutrition (scaled-amount coherence) | `tests/case-05-06-portions.test.mjs` | UNIT_TESTED (1 test) |
| 7 | Protein optimization cannot force the identical lunch 7 days | `tests/case-07-repetition.test.mjs` | UNIT_TESTED (3 tests) |
| 8 | A plan failing hard (safety-critical) audit gates is not delivered as-is (safe ladder engaged) | `tests/case-08-09-safe-ship.test.mjs` | UNIT_TESTED (3 tests) |
| 9 | Allergen violation always blocks | `tests/case-08-09-safe-ship.test.mjs` | UNIT_TESTED (3 tests) |
| 10 | Legacy NASM target calculations unchanged (golden vectors) | `tests/case-10-nasm-golden.test.mjs` | UNIT_TESTED (5 tests) |
| 11 | Family shared-meal portions sum to cooking quantity | DEFERRED (Phase 9) — documented, not faked |
| 12 | Minor member never receives adult deficit logic | DEFERRED (Phase 7/9) — documented, not faked |

## Broader Phase-1 checks (in `tests/phase1-engine.test.mjs`)
role classifier coverage · slot×role matrix · swap options exact-slot · no-candidate explicit state · repetition exclusion in top-up pass · AI selection rejects unknown IDs · mixed-mode per-day intl cap · western mode unchanged · non-SL countries unaffected · SL safe-retry ladder determinism.

## Live/legacy suites (NOT run in Phase 1 — safety override)
`run-all-audits.mjs` and its 15 suites hit **production** platearchitect.com and MINT test profiles (production D1 writes). Frozen per safety override. Deferred to a staging deployment (Phase 17 gate). Locally verified instead: tsc, eslint, cf:build, full golden suite.
