#!/bin/bash
# ═══════════════════════════════════════════════════════════
# VERIFY v5 — handover audit: server up → health/PWA/API checks
#   → landing → 24-step funnel → paywall → dashboard → console
# ═══════════════════════════════════════════════════════════
cd /home/z/my-project
AB="agent-browser"
OUT=/home/z/my-project/scripts/verify
mkdir -p "$OUT"
PASS=0; FAIL=0
ok()   { echo "✔ $1"; PASS=$((PASS+1)); }
bad()  { echo "✘ $1"; FAIL=$((FAIL+1)); }

# ── server up (single-call rule) ──
if ! curl -s -o /dev/null -m 2 http://localhost:3000/api/health; then
  nohup node node_modules/.bin/next dev -p 3000 > dev.log 2>&1 &
  for i in $(seq 1 25); do sleep 2; curl -s -o /dev/null -m 2 http://localhost:3000/api/health && break; done
fi

echo "── 1. API layer ──"
H=$(curl -s http://localhost:3000/api/health); echo "$H" | head -c 300; echo
echo "$H" | grep -q '"ok":true' && ok "health ok" || bad "health"
echo "$H" | grep -q '"recipes":75' && ok "recipes=75" || bad "recipes count"
S=$(curl -s http://localhost:3000/api/scarcity); echo "$S" | head -c 160; echo
echo "$S" | grep -q 'lifetime' && ok "scarcity dual counters" || bad "scarcity"
M=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/manifest.webmanifest)
[ "$M" = "200" ] && ok "manifest 200" || bad "manifest ($M)"
SW=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/sw.js)
[ "$SW" = "200" ] && ok "sw.js 200" || bad "sw.js ($SW)"
IC=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/icons/icon-192.png)
[ "$IC" = "200" ] && ok "icon 200" || bad "icon ($IC)"
SM=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/sitemap.xml)
[ "$SM" = "200" ] && ok "sitemap 200" || bad "sitemap ($SM)"
WB=$(curl -s -X POST http://localhost:3000/api/stripe/webhook -H 'Content-Type: application/json' -d '{"type":"ping"}' -o /dev/null -w '%{http_code}')
[ "$WB" = "503" ] && ok "webhook fail-closed without secret (503)" || bad "webhook unguarded ($WB)"
EX=$(curl -s "http://localhost:3000/api/export?profileId=nonexistent" -o /dev/null -w '%{http_code}')
[ "$EX" = "404" ] && ok "export 404 on unknown profile" || bad "export ($EX)"

echo "── 2. browser: landing ──"
$AB open http://localhost:3000 >/dev/null 2>&1; sleep 4
$AB eval "localStorage.clear()" >/dev/null 2>&1
$AB reload >/dev/null 2>&1; sleep 6
$AB screenshot "$OUT/v5-01-landing.png"
$AB eval "document.querySelector('link[rel=manifest]')?.href || 'no-manifest'" | grep -q manifest && ok "manifest linked" || bad "manifest link"

click_ref() {
  local pattern="$1"
  for attempt in 1 2 3; do
    local ref
    ref=$($AB snapshot 2>/dev/null | grep -iE '(button|option|tab|link|menuitem|radio)[^"]*"[^"]*'"$pattern" | grep -oE 'ref=e[0-9]+' | head -1 | sed 's/ref=//')
    if [ -n "$ref" ]; then
      if $AB click "$ref" >/dev/null 2>&1; then return 0; fi
      $AB eval "window.scrollBy(0, 260)" >/dev/null 2>&1
      sleep 1
    else
      sleep 1
    fi
  done
  $AB eval "(function(){var els=Array.prototype.slice.call(document.querySelectorAll('button,[role=option],a,[role=tab]'));var el=els.find(function(e){return (e.textContent||'').toLowerCase().indexOf('$pattern'.replace(/\\\\/g,'').toLowerCase())>=0});if(el){el.click();return 'clicked'}return 'notfound'})()" 2>/dev/null | grep -q clicked
}
cr()   { click_ref "$1" || echo "⚠ miss (non-fatal): $1"; }
# Universal footer advancer: clicks the first visible footer CTA
# (Continue / Unlock Deep Scan / Skip / Generate). Non-fatal.
next_step() {
  $AB eval "(function(){var b=Array.prototype.slice.call(document.querySelectorAll('button'));var n=b.find(function(e){var t=(e.textContent||'').trim();return /^(Continue|Unlock Deep Scan|Skip to answers|Skip|Generate My Plan)/i.test(t)&&e.offsetParent!==null});if(n){n.click();return 'clicked'}return 'none'})()" 2>/dev/null | grep -q clicked || true
  sleep 1
}

# hydration-safe start loop (entrance animation swallows early clicks)
start_assessment() {
  for i in 1 2 3 4 5 6; do
    click_ref 'Architect My Plan' || true
    sleep 2
    if $AB eval "document.body.innerText.includes('NASM ASSESSMENT')" 2>/dev/null | grep -q true; then return 0; fi
    $AB eval "Array.prototype.find.call(document.querySelectorAll('button'),function(e){return (e.textContent||'').indexOf('Architect My Plan')>=0}).click()" >/dev/null 2>&1
    sleep 2
    if $AB eval "document.body.innerText.includes('NASM ASSESSMENT')" 2>/dev/null | grep -q true; then return 0; fi
  done
  return 1
}
start_assessment || { echo 'ABORT: could not enter assessment'; $AB screenshot "$OUT/v5-abort.png"; exit 1; }
ok "assessment entered"
$AB screenshot "$OUT/v5-02-q1.png"

# NASM core 16 — answer then advance (grids auto-advance; helper is a no-op then)
cr 'Fat Loss'; next_step
ref=$($AB snapshot 2>/dev/null | grep -iE 'textbox' | grep -oE 'ref=e[0-9]+' | head -1 | sed 's/ref=//')
$AB type "$ref" "sri lanka" >/dev/null 2>&1; sleep 1.2
cr 'Sri Lanka'; sleep 1; next_step
next_step; next_step   # city + age passthrough steps
cr 'Omnivore'; next_step
cr 'no allergies'; next_step
next_step              # height/weight defaults
cr 'Male'; next_step
next_step              # weight
cr '3–4 workouts'; next_step
cr 'Mixed'; next_step
cr '7–8 hours'; next_step
cr 'Moderate'; next_step
cr 'Balanced'; next_step
cr '30 min'; next_step
$AB screenshot "$OUT/v5-03-deepscan-intro.png"
# Deep Health Scan (8 optional signals) — push through with Continue/Skip
for step in 1 2 3 4 5 6 7 8 9 10; do
  $AB eval "(function(){var b=Array.prototype.slice.call(document.querySelectorAll('button'));var n=b.find(function(e){return /^(Continue|Unlock Deep Scan|Skip|Generate)/i.test((e.textContent||'').trim())});if(n){n.click();return 1}return 0})()" >/dev/null 2>&1
  sleep 0.8
  if $AB eval "document.body.innerText.includes('ARCHITECTING') || document.body.innerText.includes('Generating') || document.body.innerText.includes('Analyzing')" 2>/dev/null | grep -q true; then break; fi
done
$AB screenshot "$OUT/v5-04-generating.png"
echo "waiting for paywall (baseline ≤40s + audit)…"
PAYWALL=0
for i in $(seq 1 30); do
  sleep 3
  if $AB eval "document.body.innerText.includes('FOUNDER PRICING') || document.body.innerText.includes('Unlock My Plan') || document.body.innerText.includes('Founding Member')" 2>/dev/null | grep -q true; then PAYWALL=1; break; fi
done
[ "$PAYWALL" = "1" ] && ok "paywall reached" || bad "paywall never reached"
$AB screenshot "$OUT/v5-05-paywall.png"
$AB eval "document.body.innerText" 2>/dev/null | grep -qiE 'audit engine|verified' && ok "audit badge on paywall" || bad "audit badge"

echo "── 3. checkout → dashboard ──"
cr 'Continue — 9.99' || cr 'Monthly' || cr '9.99' || true; sleep 1.5
$AB screenshot "$OUT/v5-06-checkout.png"
$AB eval "(function(){var b=Array.prototype.slice.call(document.querySelectorAll('button'));var n=b.find(function(e){return /complete|pay|unlock|dashboard|1-click/i.test(e.textContent||'')});if(n){n.click();return 1}return 0})()" >/dev/null 2>&1
sleep 4
for i in $(seq 1 12); do
  if $AB eval "document.body.innerText.includes('Daily Coach') || document.body.innerText.includes('GOOD') || document.body.innerText.includes('streak')" 2>/dev/null | grep -q true; then break; fi
  sleep 2
done
$AB screenshot "$OUT/v5-07-dashboard.png"
$AB eval "document.body.innerText" 2>/dev/null | grep -qiE 'Daily Coach' && ok "dashboard coach" || bad "dashboard coach"
cr 'Vital Signals' || true; sleep 2
$AB screenshot "$OUT/v5-08-signals.png"

echo "── 4. console errors ──"
$AB console 2>/dev/null | grep -iE "error" | grep -viE "aria|Attribute" > /tmp/v5-console.txt
if [ -s /tmp/v5-console.txt ]; then bad "console errors:"; cat /tmp/v5-console.txt | head -5; else ok "zero console errors"; fi

echo
echo "════ RESULT: $PASS passed · $FAIL failed ════"
