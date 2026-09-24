# Plate Architect — Brand Identity v1.0

**Status:** approved identity system (2026-09-16). Assets generated from `brand/foundry.mjs`
(single source of truth — same convention as `src/lib/pricing.ts`). Presentation:
`brand/board/brand-board.html` (open in browser; fonts load from Google Fonts).

**Personas applied:** identity designer (Rams-grade restraint), brand architect
(one ownable idea, not decoration), marketer (slogan survives the billboard/mother/app-store tests),
brand manager (continuity with the deployed ink+gold product world).

---

## 1. The idea — a plate, drawn like a building

Every nutrition brand owns the same visual landfill: leaves, apples, hearts, swooshing humans.
This product's structural claim is **precision**: nothing reaches the user without passing a
27-gate audit. So the mark is a plate rendered as an **architectural technical drawing**:

| Element | Meaning |
|---|---|
| Rim (heavy circle) | The wall — load-bearing structure, like the NASM math under every plan |
| Well + full cross (hairline) | The plate quartered into sections; drafting precision, not decoration |
| Gold center dot | The origin datum — the single point all 27 measurements reference |
| Dimension line (large formats) | The audit made visible; extension lines never touch the object (drafting etiquette) |

The wordmark is custom-drawn geometric capitals (pure paths — no font file, ours forever),
set as a **blueprint title block**: `PLATE` tracked wide over `ARCHITECT` set tight, centered
into a stable pyramid. The crossbar of every **A** is a dimension line (ink bar, gold overshoot
stubs, end ticks) — the audit signature carried inside the letterforms.

## 2. Slogan system

**Master: "Your plate, engineered."**

- *Your* — carries the 24-signal personalization.
- *plate* — anchors the product domain.
- *engineered* — claims the method (architect + auditor + adapter); past participle = the work
  is already verified before you finish the sentence.

| Slot | Line | Where it lives |
|---|---|---|
| MASTER | Your plate, engineered. | Hero, og-banner, email footer, app splash |
| PROOF | 27 gates before it reaches your plate. | Paywall, checkout, audit-report stamp |
| HERO SUB | AI-built 7-day meal plans from foods actually sold near you — audited to the gram before you see a single meal. | Under the master line on the landing hero |
| TRIAD | Architected. Audited. Adapted. | Feature pillars, comparison table, deck closer |
| SI · LK | සැලසුම් කළ ආහාරයක්. සහතික කළ ප්‍රතිඵලයක්. | /lk + runner campaign — **pending native Sinhala review** |

Killed alternatives (and why): "Eat by design" (anonymous), "Every gram, by design" (clinical
weigh-scale skew), "The blueprint for eating well" ("eating well" is commodity vocabulary),
"Diet plans, drafted" (we sell architected plans, not diet plans), "Nothing hits your plate
unaudited" (aggressive — its DNA survives in the PROOF line).

## 3. Color

| Token | Hex | Use |
|---|---|---|
| Drafting Ink | `#050507` | Primary surface; strokes on paper |
| Paper | `#FAF7F0` | Warm drafting paper (not clinical white); strokes on ink |
| Datum Gold | `#D4AF37` (`#A97F1E` deep on paper, `#F5C84C` light on ink) | The audit accent: datum dot, dimension lines, A crossbar. Never for text walls |
| Blueprint | `#2B4FC4` | Secondary mode: print, stickers, light surfaces wanting color |
| Cyber | `#00E5FF` | UI-only (data viz, live signals). **Never in the logo** |

Continuity note: ink + gold are the deployed product world (`globals.css` God Mode tokens) —
the identity formalizes it rather than repainting the app.

## 4. Typography

- **Space Grotesk** (deployed via next/font) — display + UI voice.
- **Geist Mono** — data, audit reports, measurements, prices. The brand speaks in
  measurements; mono is the receipt.
- **Noto Sans Sinhala** — Sinhala voice (deployed on /lk).
- The wordmark is geometry, not type — never retyped, only placed.

## 5. Asset map (all generated — never hand-edit)

```
brand/foundry.mjs                     generator (single source of truth)
brand/logo/pa-mark.svg                ink mark on paper
brand/logo/pa-mark-reversed.svg       paper mark on ink
brand/logo/pa-mark-blueprint.svg      blueprint tile
brand/logo/pa-mark-detailed.svg       + hatch + dimension line (≥240px only)
brand/logo/pa-mark-mono.svg           currentColor, one-color print
brand/logo/pa-wordmark*.svg           title block (light / reversed / one-line)
brand/logo/pa-lockup*.svg             horizontal (light/reversed), stacked
brand/logo/favicon.svg                ink-tile app icon
brand/logo/maskable.svg               Android maskable (safe zone)
brand/logo/png/                       icon-512/192/1024, favicon-48,
                                      apple-touch-icon (180), maskable-512,
                                      og-preview (1200×630) — drop-in for public/icons/
```

Regenerate: `node brand/foundry.mjs` (SVGs) · `--png` (rasters) · `--qa` (visual QA sheets).
Geometry numbers live only in `foundry.mjs`.

## 6. Usage rules (the 28th gate)

1. Clear space ≥ 0.5× the mark's diameter on all sides.
2. Minimum sizes: lockup 220px wide · wordmark block 120px wide · mark alone 24px.
   Below 24px use the app icon. Detailed variant ≥240px only.
3. Never rotate, outline, shadow, gradient or recolor the assets (ink/paper/gold/blueprint/mono only).
4. Never retype the wordmark; never restyle the slogan — "Your plate, engineered." exact punctuation.
5. Contrast flips are a release blocker: ink mark never on dark, paper mark never on light.

## 7. Integration checklist (not yet applied to the live app)

- [ ] Replace `public/logo.svg` with `brand/logo/favicon.svg` content (navbar tile).
- [ ] Replace `public/icons/*` from `brand/logo/png/` (icon-512/192, favicon-48,
      apple-touch-icon, maskable-512) + add `public/favicon.svg`.
- [ ] Landing + /lk + /jog headers → `pa-lockup-reversed.svg` (or one-line at small widths).
- [ ] og-banner.jpg → regenerate from `og-preview.png` (+ slogan text via next/og).
- [ ] Hero: master slogan + HERO SUB; paywall: PROOF line; emails: wordmark block signature.
- [ ] Runner banners v2: mark + dimension-line corner motifs.
- [ ] After deploy: `node scripts/run-all-audits.mjs` + `audit-surface.mjs` green.
