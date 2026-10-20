# /docs/v3 — V3 Program Source of Truth (index)

| File | Contents |
|---|---|
| 00-program-charter.md | mission, outcomes, metrics, exit gates, access boundaries |
| 01-current-state-audit.md | evidence-based baseline + P0/P1/P2 defect table |
| 02-feature-registry.md | feature registry, journey/friction, security/payments risk, nutrition data audit, backlog, architecture (docs 02–07 of the mandated set, consolidated) |
| 08-17-deliverables.md | Smart Plate spec, provenance, household, contracts, UX, tests, video storyboard, deploy/rollback, release evidence, known issues (docs 08–17 of the mandated set, consolidated) |

Evidence lives in `/artifacts/v3/` (gitignored; listed in manifests below):
- `audit/` — run-all-audits baseline + post-deploy logs
- `screenshots/` — baseline landing/lk/founder48, QA walkthrough (qa_01…14), Smart Plate UI, landing sections
- `video/` — all 8 deliverables (see 08-17 §14) + raw segments + edit intermediates
- Video files mirrored for serving at `public/media/` (deployed with the Worker assets).
