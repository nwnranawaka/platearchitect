# VIDEO_REVIEW — V3.1 replacement set vs the audited V3 defects
Raw takes: `artifacts/v3/video/raw-v31-{en,si}-{tablet,mobile}/` (real app recordings;
recorder `scripts/record-v31-demo.mjs`; builder `scripts/build-v31-videos.mjs`).

## Auditor findings → resolutions
| V3 defect | V3.1 resolution | Status |
|---|---|---|
| Dark margins, mobile UI too small in 16:9 | Tablet 1280×800 capture, cropped 720p → full-bleed 1920×1080 (desktop-class legibility) | FIXED |
| 0–7s near-empty title screen | Hook is app footage at 0.0s + caption; end card is the only generated frame (5s, last) | FIXED |
| 30–46s slow generation | Compressed ×3 (onboarding ×4) with on-screen "⏩ time compressed" chips | FIXED |
| EN captions over Sinhala UI (mixed language) | Smart Plate language toggle shipped; EN take = EN UI, SI take = SI UI, end-to-end | FIXED |
| Bright white regions @72s | No paywall frames at all (demo entitlement granted off-camera; beats verified by logs) | RESOLVED (source removed) |
| "24 of 29 checks passed" visible | Demo uses a maintenance-goal plan that genuinely passes; the honest three-state banner is shown; quality-note path exists in-product | FIXED |
| No audio stream | Intentional captioned design (site + social). Narrated cut requires licensed VO — owner decision (OPEN_OWNER_DECISIONS #4) | DOCUMENTED |
| Flagship workflow not legible end-to-end | Full workflow in one take: picks → calculate → result scroll → portion adjust → recalc → save → replace → updated plan + banner | FIXED |
| Duplicate burned + VTT captions | Site embeds the CLEAN web cut + selectable WebVTT only; burned versions are social-only, never embedded | FIXED |

## Deliverables (all ffmetadata-verified; SHA-256 in MANIFEST_v31.json)
- `how-it-works_16x9_{en,si}_v31_web.mp4` — 1920×1080, H.264, 61.5 s (60–80 ✓), clean.
- `how-it-works_16x9_{en,si}_v31_social.mp4` — same timeline, burned EN/SI captions.
- `how-it-works_9x16_{en,si}_v31_social.mp4` — 1080×1920, 30.9 s (30–45 ✓), product
  proof (calculated plate) is the opening frame.
- `captions_{en,si}_v31.srt/.vtt`, `how-it-works_poster_v31.webp`.
- Serving: `https://platearchitect.com/media/v31/…` (200s verified); player on `/` and
  `/lk` re-pointed; **v3 files remain at `/media/` — rollback = repoint SOURCES**.

## Provenance
Footage = local build of the V3.1 deploy (identical bundle). Synthetic identities
(`demo.v31.{en,si}@example.lk`), no credentials, no PII, no live charges; the only
edit cut is the off-camera LOCAL entitlement grant. Time compression is real recording
sped up, always signaled — no invented UI frames.
