# KNOWN ISSUES (post-Phase-1)

Open items are tracked here with owner-classification. "Accepted-risk" items require an ADR before closure.

| # | Issue | Class | Status |
|---|---|---|---|
| K1 | SL fat-loss baselines may still miss the ≥90% protein band on some days (SL pool is protein-light; composed-meal templates are Phase 4). Delivery remains live with visible audit score; AI upgrade (candidate-ID mode) can lift it. | ACCEPTED-RISK (ADR-0005) | OPEN |
| K2 | `slk-004` vegetarian row contains "Maldive fish (optional)". DB frozen (Phase 1); code filter prevents selection for vegetarians. Proposed data fix SQL in ADR-0004 appendix awaits architect review. | DATA (frozen) | MITIGATED-IN-CODE |
| K3 | Legacy global pack contains non-local "health-food" items (seitan, protein powder, lupini). Harmless for SL LOCAL users (hard filter); still reachable for MIXED/WESTERN. Phase 5 data program will re-verify. | ACCEPTED-RISK | OPEN |
| K4 | Portion amounts for non-metric units ("2 tbsp", "1 can", "as needed") do not scale with k. Full fix = Phase 3 structured quantities. | ACCEPTED-RISK | OPEN |
| K5 | Repetition cap is name-based; same base dish with different names (e.g. two ceviche rows) counts separately. Name-normalization in Phase 2. | MINOR | OPEN |
| K6 | `seed-all.mjs` hardcodes `/home/z/my-project` (broken on this machine) and would re-seed fake scarcity counters (376/91) contradicting the real-zeros reset. Not fixed here (out of Phase 1 scope, touches data tooling). Needs: path fix + zero counters. | TOOLING | OPEN |
| K7 | Live audit suites (15) not run this phase — they write test profiles to production D1. Must run on staging before any release (Phase 17). | PROCESS | OPEN |
| K8 | Weather "hot" definition differs between prompt (>28 °C) and weather band (≥32 °C). Cosmetic inconsistency; align in Phase 4. | MINOR | OPEN |
| K9 | Audit "27 gates" marketing copy now says 29 (two gates added). Verify all surface copy (done for code references; landing copy updated in this branch). | COPY | RESOLVED this branch |
| K11 | Legacy D1 rows `rc_t15_seitan_01/02` carry double-encoded tags JSON (literal \" in the column) — their tag boosts never worked in production. Test harness decodes defensively; proper fix = data migration (frozen this phase). | DATA (frozen) | MITIGATED-IN-TESTS |
| K12 | MIXED-mode degraded fallback: if the intl cap would empty a slot pool entirely, the legacy unfiltered pool is used (visible via audit findings). Not reachable for SL personas in tests; kept as explicit last resort vs empty slots. | ACCEPTED-RISK | OPEN |
| K10 | `.env` was historically committed (pre-2026-09-07 sandbox commits may contain old values). Rotation of any credential that may have been in that file is RECOMMENDED (owner action; not executed here). | SECURITY | OPEN — owner action |
