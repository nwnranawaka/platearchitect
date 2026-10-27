# OPEN_OWNER_DECISIONS — items requiring owner authorization (V3.1)

| # | Decision | Why it needs the owner | Ready-to-run once approved |
|---|---|---|---|
| 1 | **Rotate ADMIN_TOKEN** | new value must arrive via a secure channel, never chat | `wrangler secret put ADMIN_TOKEN` (cockpit sessions auto-invalidate; user sessions unaffected — SESSION_SECRET signer) |
| 2 | **Private git remote** | repo must be owner-owned/private | create empty repo → final secret scan → push local history (`gitx` tooling in `.zscripts/`) |
| 3 | **Family Kitchen launch** | family pricing is a commercial decision | `wrangler secret/var put FAMILY_KITCHEN_ENABLED 1` (+ pricing copy in pricing.ts) — feature verified end-to-end on staging/local |
| 4 | **Narrated video VO** | licensed EN/SI voice required (no synthetic-real-person voices) | re-run `build-v31-videos.mjs` with the audio track muxed in |
| 5 | **Further SL protein depth** (close remaining fat-loss/veg band majors fully) | commissioning more T1/T2-grade rows is a curation investment | append rows via `scripts/seed-v31-protein.mjs` pattern → re-run persona matrix |
| 6 | **ADMIN_TOKEN-compromise log review window** | needs owner judgment on retained wrangler logs | `wrangler tail` + deployment audit available on request |
