#!/bin/bash
# ═══════════════════════════════════════════════════════════
# FUNNEL WALK v2 — pricing $9.99/$299 + audit pipeline E2E
# Ref-based clicking (snapshot → interactive-role ref → click).
# Abort on any missed step — no silent failures.
# ═══════════════════════════════════════════════════════════
AB="agent-browser"
OUT=/home/z/my-project/scripts/verify
mkdir -p "$OUT"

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
  # final fallback: dispatch a JS click by text content (bypasses hit-testing)
  echo "JS-FALLBACK: $pattern"
  $AB eval "(function(){var els=Array.prototype.slice.call(document.querySelectorAll('button,[role=option],a,[role=tab]'));var el=els.find(function(e){return (e.textContent||'').toLowerCase().indexOf('$pattern'.toLowerCase())>=0});if(el){el.click();return 'clicked'}return 'notfound'})()" 2>/dev/null | grep -q clicked
}
cr() { click_ref "$1" || { echo "ABORT at: $1"; exit 1; }; }

echo "── fresh session ──"
$AB open http://localhost:3000 >/dev/null 2>&1; sleep 3
$AB eval "localStorage.clear()" >/dev/null 2>&1
$AB reload >/dev/null 2>&1; sleep 3
$AB screenshot "$OUT/v2-01-landing-hero.png"

# capture pricing section
$AB eval "document.querySelector('#pricing')?.scrollIntoView({behavior:'instant'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v2-01b-landing-pricing.png"
$AB eval "window.scrollTo(0,0)" >/dev/null 2>&1; sleep 1

cr 'Architect My Plan'
sleep 2
$AB screenshot "$OUT/v2-02-q1.png"

# Q1 goal
cr 'Fat Loss'; sleep 1.5
# Q2 country
ref=$($AB snapshot 2>/dev/null | grep -iE 'textbox' | grep -oE 'ref=e[0-9]+' | head -1 | sed 's/ref=//')
$AB type "$ref" "japan" >/dev/null 2>&1; sleep 1.5
cr 'Japan'; sleep 1.5
cr 'Continue'; sleep 1.5
# Q3 city → Continue (default)
cr 'Continue'; sleep 1.5
# Q4 weather info → Continue
cr 'Continue'; sleep 1.5
# Q5 diet
cr 'Omnivore'; sleep 1.5
# Q6 allergies
cr 'no allergies'; sleep 1.2
cr 'Continue'; sleep 1.5
# Q7 age
cr 'Continue'; sleep 1.5
# Q8 gender
cr 'Male'; sleep 1.5
# Q9 body
cr 'Continue'; sleep 1.5
# Q10 workout freq
cr '3–4 workouts'; sleep 1.5
# Q11 training style
cr 'Mixed'; sleep 1.5
# Q12 sleep
cr 'Continue'; sleep 1.5
# Q13 stress
cr 'Moderate'; sleep 1.5
# Q14 cycle (male → skip)
cr 'Continue'; sleep 1.5
# Q15 macro pref
cr 'Balanced'; sleep 1.5
# Q16 cooking time → submit
cr '30 min'; sleep 1
cr 'Generate My Plan'
echo "── submitted $(date +%s) ──"
$AB screenshot "$OUT/v2-03-generating.png"

# wait through generating (audit phases) → paywall
for i in 1 2 3 4 5 6 7 8 9; do
  sleep 10
  if $AB snapshot 2>/dev/null | grep -qE 'Founding offers|Plan locked|Lifetime Founder'; then break; fi
done
$AB screenshot "$OUT/v2-04-paywall.png"
$AB snapshot 2>/dev/null | grep -iE 'Audit Engine|checks passed|Lifetime Founder|Founder Membership|score' | head -10
echo "── paywall captured $(date +%s) ──"

# select lifetime offer, checkout
cr 'Lifetime Founder'; sleep 1.5
$AB screenshot "$OUT/v2-05-paywall-lifetime-selected.png"
cr 'Unlock My Plan'; sleep 1
$AB screenshot "$OUT/v2-06-checkout-dialog.png"
sleep 4

# dashboard
for i in 1 2 3 4 5; do
  if $AB snapshot 2>/dev/null | grep -qE '7-Day Plan|Macro Tracker|Verified by the AI Audit'; then break; fi
  sleep 3
done
$AB screenshot "$OUT/v2-07-dashboard.png"
$AB snapshot 2>/dev/null | grep -iE 'Verified|Audit Engine|checks|score' | head -6
echo "── console (last lines) ──"
$AB console 2>/dev/null | grep -iE 'error|warn' | tail -5
# legal page check
$AB open http://localhost:3000/disclaimer >/dev/null 2>&1; sleep 3
$AB screenshot "$OUT/v2-08-disclaimer.png"
echo "── WALK DONE ──"
