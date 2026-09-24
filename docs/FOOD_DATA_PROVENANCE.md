# FOOD DATA PROVENANCE

**Status:** PROVENANCE POLICY ADOPTED · no external data imported yet (Phase 5 pending)

## Policy
1. **No scraping of copyrighted databases.** Ever.
2. Every FoodItem (Phase 2+) carries `sourceId, sourceVersion, sourceReference, license, verificationStatus`. **No food becomes ACTIVE without provenance.**
3. Candidate legitimate sources to evaluate (licensing/commercial-use status must be documented BEFORE any import):
   - Sri Lankan Food Composition Database (Medical Research Institute / Dept. of Health — evaluate terms)
   - FAO/INFOODS regional tables — evaluate terms
   - USDA FoodData Central (public-domain values, verify per-item)
   - Peer-reviewed literature values (cited per item)
   - Vendor/manufacturer labels (user/admin-entered, cited)
4. Pipeline: `RAW SOURCE → normalize → unit normalization → validation ranges → provenance record → nutrition review → ACTIVE`. Rejection at any step returns the item to review, never silently drops it.
5. **Legacy V1 recipe nutrition** (153 hand-entered rows): marked `verificationStatus: LEGACY_UNVERIFIED` once Phase 2 entities exist. No bulk edits without tests (ADR-0004 rationale).

## Known legacy contradictions (documented, NOT bulk-fixed in Phase 1)
- `slk-004 Kiribath with Lunu Miris` — `diet='vegetarian'` but ingredient "Maldive fish (optional)". Phase 1 code-level mitigation: vegetarian profiles filter fish-text recipes pre-selection (`plan-builder.ts`), so the row cannot produce a critical audit failure. Proper fix = data edit → **proposed SQL stored in `docs/decisions/adr-0004` appendix, requires architect review + tested migration; NOT executed** (production D1 is frozen for this phase).
- "balaya/balaya-class" ambiguity, mixed cooked/raw gram bases — listed in KNOWN_ISSUES for the Phase 5 program.
