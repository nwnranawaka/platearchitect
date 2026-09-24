#!/bin/bash
# ═══════════════════════════════════════════════════════════
# FUNNEL WALK v4 — cinematic landing + Daily Coach + Sri Lanka
# Ref-based clicking (snapshot → ref → click, JS fallback).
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
  echo "JS-FALLBACK: $pattern"
  $AB eval "(function(){var els=Array.prototype.slice.call(document.querySelectorAll('button,[role=option],a,[role=tab]'));var el=els.find(function(e){return (e.textContent||'').toLowerCase().indexOf('$pattern'.toLowerCase())>=0});if(el){el.click();return 'clicked'}return 'notfound'})()" 2>/dev/null | grep -q clicked
}
cr()  { click_ref "$1" || { echo "ABORT at: $1"; exit 1; }; }
crw() { click_ref "$1" || echo "warn: $pattern not clicked"; }   # non-fatal

echo "── fresh session ──"
$AB open http://localhost:3000 >/dev/null 2>&1; sleep 3
$AB eval "localStorage.clear()" >/dev/null 2>&1
$AB reload >/dev/null 2>&1; sleep 5
$AB screenshot "$OUT/v4-01-hero.png"

# cinematic sections
$AB eval "document.querySelector('img[alt=\"AI visualization of your body\\'s vital signals\"]')?.scrollIntoView({block:'center'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v4-02-signals.png"
$AB eval "document.querySelector('img[alt=\"The AI Audit Engine — every plan verified before delivery\"]')?.scrollIntoView({block:'center'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v4-03-audit.png"
$AB eval "document.querySelector('img[alt=\"Breakfast that ends the morning crash\"]')?.scrollIntoView({block:'center'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v4-04-gallery.png"
$AB eval "document.querySelector('img[alt=\"The daily streak flame — your motivation engine\"]')?.scrollIntoView({block:'center'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v4-05-coach-section.png"
$AB eval "document.querySelector('#pricing')?.scrollIntoView({behavior:'instant'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v4-06-pricing.png"
$AB eval "window.scrollTo(0,0)" >/dev/null 2>&1; sleep 1

# start assessment — retry until the view actually changes (hydration-safe)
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
start_assessment || { echo 'ABORT: could not enter assessment'; exit 1; }
sleep 1
$AB screenshot "$OUT/v4-07-q1.png"

# 16-step NASM core — walk with Sri Lanka
cr 'Fat Loss'; sleep 1.2
ref=$($AB snapshot 2>/dev/null | grep -iE 'textbox' | grep -oE 'ref=e[0-9]+' | head -1 | sed 's/ref=//')
$AB type "$ref" "sri lanka" >/dev/null 2>&1; sleep 1.5
cr 'Sri Lanka'; sleep 1.2
cr 'Continue'; sleep 1.2
cr 'Continue'; sleep 1.2
cr 'Continue'; sleep 1.2
cr 'Omnivore'; sleep 1.2
cr 'no allergies'; sleep 1
cr 'Continue'; sleep 1.2
cr 'Continue'; sleep 1.2
cr 'Male'; sleep 1.2
cr 'Continue'; sleep 1.2
cr '3–4 workouts'; sleep 1.2
cr 'Mixed'; sleep 1.2
cr 'Continue'; sleep 1.2
cr 'Moderate'; sleep 1.2
cr 'Continue'; sleep 1.2
cr 'Balanced'; sleep 1.2
cr '30 min'; sleep 1

# Deep Scan block (non-fatal — labels verified in v3)
click_ref 'Generate My Plan' || true; sleep 1
click_ref 'Continue' || true; sleep 1          # intro interstitial
click_ref 'Afternoon slump' || true; sleep 0.8
click_ref 'Continue' || true; sleep 0.8
click_ref 'Stressed' || true; sleep 0.5
click_ref 'Mood swings' || true; sleep 0.5
click_ref 'Continue' || true; sleep 0.8
click_ref 'I run hot' || true; sleep 0.8
click_ref 'Bloating' || true; sleep 0.5
click_ref 'Continue' || true; sleep 0.8
click_ref 'Late screens' || true; sleep 0.5
click_ref 'City pollution' || true; sleep 0.5
click_ref 'Continue' || true; sleep 0.8
click_ref 'None' || true; sleep 0.8
click_ref 'Continue' || true; sleep 0.8
click_ref 'Fully healthy' || true; sleep 0.8
click_ref 'Sweets' || true; sleep 0.5
click_ref 'Generate My Plan' || click_ref 'Generate' || true
echo "── submitted $(date +%s) ──"
$AB screenshot "$OUT/v4-08-generating.png"

# generating → paywall (audit pipeline can take a while)
for i in $(seq 1 16); do
  sleep 10
  if $AB snapshot 2>/dev/null | grep -qE 'Founding offers|Plan locked|Lifetime Founder'; then break; fi
done
$AB screenshot "$OUT/v4-09-paywall.png"
$AB snapshot 2>/dev/null | grep -iE 'Audit Engine|checks|Lifetime Founder|Founder Membership' | head -8

# checkout (monthly path this time)
cr 'Founder Membership'; sleep 1
cr 'Unlock My Plan'; sleep 1
$AB screenshot "$OUT/v4-10-checkout.png"
sleep 4

# dashboard → Daily Coach tab (default)
for i in 1 2 3 4 5; do
  if $AB snapshot 2>/dev/null | grep -qE 'Daily Coach|7-Day Plan|Macro Tracker'; then break; fi
  sleep 3
done
sleep 1
$AB screenshot "$OUT/v4-11-coach-tab.png"
$AB snapshot 2>/dev/null | grep -iE "Today's 3 moves|Hydration tracker|Daily check-in|streak" | head -8

# check-in: energy ⚡ + mood Good + submit
cr '⚡'; sleep 0.5
cr 'Good'; sleep 0.5
cr 'Log my check-in'; sleep 2.5
$AB screenshot "$OUT/v4-12-checkin-done.png"
$AB snapshot 2>/dev/null | grep -iE 'LOGGED TODAY|streak' | head -4

# water: first two glasses (aria-label click)
$AB eval "document.querySelector('button[aria-label^=\"Glass 1 \"]')?.click(); document.querySelector('button[aria-label^=\"Glass 2 \"]')?.click(); 'ok'" 2>/dev/null
sleep 1

# meal plan tab
cr 'Meal Plan'; sleep 1.5
$AB screenshot "$OUT/v4-13-mealplan-sl.png"
$AB snapshot 2>/dev/null | grep -iE 'kola kenda|parippu|kiribath|hoppers|thiyal|Day 1|Sri Lankan' | head -6

# vital signals tab
cr 'Vital Signals'; sleep 1.5
$AB screenshot "$OUT/v4-14-signals-report.png"
$AB snapshot 2>/dev/null | grep -iE 'SIGNALS FUSED|Afternoon slump|I run hot' | head -4

# back to coach for final state
cr 'Daily Coach'; sleep 1.5
$AB screenshot "$OUT/v4-15-coach-final.png"

echo "── console errors ──"
$AB console 2>/dev/null | grep -iE 'error' | tail -6
echo "── WALK v4 DONE ──"
