# SECURITY_AND_PRIVACY_AUDIT.md
Audit 2026-11 · Branch `release/audit-2026-11-16` · Commit `cf2f108`

## 1. Architecture assessment (post-fix state)

| Area | Finding (pre-audit) | State now |
|---|---|---|
| Session cookies | `pa_user` HMAC, httpOnly+secure+SameSite=Lax+30d — solid | unchanged; SIGNING_KEY mint/verify now BOTH SESSION_SECRET-only (mint fallback asymmetry removed) |
| OAuth | state cookie (10 min) + PKCE S256 (Google); FB state-only | unchanged |
| Admin auth | 9 `/api/admin/*` routes uniformly `requireAdmin`; login was plain compare, no limiter | **fixed**: constant-time compare + 5/15 min/IP limiter; 12h HMAC cookie unchanged |
| Middleware headers | had HSTS/nosniff/XFO/Referrer/Permissions | **added**: CSP (self, inline for Next, fbq origin, frame-ancestors 'self', object-src none, base-uri self) + COOP same-origin-allow-popups |
| IDOR | 10 routes trusted client profileId | **closed** (ownership guards; export/photos bound-session-only) |
| Account takeover | pending→bind on email equality | **closed** (mailbox-code verification; provider-aware) |
| SQL injection | none — `$queryRaw` × 3 are static tagged templates | unchanged |
| XSS sinks | static JSON-LD + shadcn chart CSS only; **unsubscribe page reflected the email** | **fixed** (escape + strict EMAIL_RE + CSP) |
| CSRF | SameSite=Lax + JSON POSTs; one GET-mutating endpoint (unsubscribe, token-gated by design) | unchanged, low |
| Rate limits | only track+support | **added** on 7 sensitive endpoints (in-isolate; documented ceiling) |
| Secrets | no values in repo code | **fixed repo tracking** of `.dev.vars`/`.env`/audit dumps; **owner: rotate ADMIN_TOKEN** |
| Webhook | fail-closed signature (raw body, timing-safe, ±300 s) + amount gate | unchanged core; **added** charge.refunded + subscription metadata |
| CORS | none set (same-origin only) | unchanged |
| Photo storage | D1 base64 ~600 px, 900 KB cap; **was readable/writable unauthenticated** | **fixed**: bound-owner-only read+write, upload rate-limited |

## 2. Pre-fix IDOR route table (evidence)
`GET /api/plan` · `POST /api/plan/swap`(+options, mutating re-audit) · `GET /api/plate/log` · `GET/DELETE /api/plate/save` · `GET/POST /api/photolog` (meal photos) · `GET/POST /api/checkin` (weight + free-text notes) · `GET /api/export` (full health dump + payments) · `POST /api/generate-plan` (compute + email) · `POST /api/checkout` · `POST /api/email/event` — all guarded now (`sessionOwnsProfile`; crown jewels `boundSessionOwnsProfile`).

## 3. Meta pixel / advertising — protocol compliance check
`MetaPixel.tsx` fires `init` + `PageView` only when `NEXT_PUBLIC_META_PIXEL_ID` is set; `campaign.ts:86-87` mirrors ONLY the allowlisted funnel events (founder_page_view, founder_offer_view {active}, founder_cta_click {placement}, whatsapp_click {placement}, stripe_checkout_start {plan}, assessment_start, assessment_complete) — **no weight, conditions, allergies, deepScan, photos, or health answers ever reach fbq** (verified by reading every call site). `/api/track` stores country/UTM in D1 only. **Compliant with the protocol's "no health data to Meta" rule.**

## 4. Consent, export, deletion
- **Consent**: privacy page claimed "explicit consent"; UI never collected it → **fixed**: required checkbox before generation, `Profile.consentAt` timestamp stored (additive migration).
- **Export**: `/api/export` existed → now bound-owner-only (was the worst IDOR).
- **Deletion**: still admin-only (`DELETE` via cockpit, cascades). Self-service deletion endpoint = fast-follow (privacy policy currently routes requests through the legal contact; flagged in limitations).

## 5. AI prompt injection
User free-text (city, allergies strings) enters selection/audit prompts but the production path is **candidate-ID-only** (`validatePicks` rejects unknown IDs; totals recomputed server-side; free text capped ≤120/240 chars) — injection can at most influence pick "why" lines for the attacker's own plan. Output renders as React-escaped text. Residual risk accepted + documented. `z-ai-web-dev-sdk` remains a silent third fallback provider — recommend removal (fast-follow) to eliminate the third-party sandbox data path.

## 6. Dependencies
`next ^16.1.1`, `react ^19`, prisma 6.x current. **Remove (dead)**: next-auth (zero imports), next-intl, @mdxeditor/editor, react-syntax-highlighter, docx. `npm audit` could not run in this sandbox — run during release (checklist step); no known-bad pins found by inspection.

## 7. Logging
Workers logs contain profileId+plan (webhook line) and support sender name/email. No health answers, tokens, or card data logged. Recommendation: keep Workers log retention short (already default) — acceptable.

## 8. Residual risks (ranked, honest)
1. **Wrangler account authorization** — the operator token cannot reach the deploy account (7403). Blocks deploy/migration until fixed. (Owner action.)
2. **ADMIN_TOKEN rotation** outstanding post-.dev.vars-untracking.
3. Rate limits are per-isolate — a determined distributed flood still lands N×isolate requests; D1-backed limiter is the upgrade path.
4. Self-service account deletion absent (manual via contact).
5. Anonymous-with-cuid access remains on non-crown-jewel reads (documented unguessable-id pattern).
6. Email enumeration via `codeRequired` (accepted, documented).
