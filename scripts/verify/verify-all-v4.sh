#!/bin/bash
# ═══════════════════════════════════════════════════════════
# VERIFY-ALL v4 — single-call: server up → E2E walk → API tests
# ═══════════════════════════════════════════════════════════
cd /home/z/my-project
AB="agent-browser"
OUT=/home/z/my-project/scripts/verify
mkdir -p "$OUT"

# ── server up ──
if ! curl -s -o /dev/null -m 2 http://localhost:3000/; then
  nohup node node_modules/.bin/next dev -p 3000 > dev.log 2>&1 &
  for i in $(seq 1 20); do sleep 2; curl -s -o /dev/null -m 2 http://localhost:3000/ && break; done
fi
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:3000/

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
  $AB eval "(function(){var els=Array.prototype.slice.call(document.querySelectorAll('button,[role=option],a,[role=tab]'));var el=els.find(function(e){return (e.textContent||'').toLowerCase().indexOf('$pattern'.toLowerCase())>=0});if(el){el.click();return 'clicked'}return 'notfound'})()" 2>/dev/null | grep -q clicked
}
cr()  { click_ref "$1" || { echo "ABORT at: $1"; exit 1; }; }

echo "── fresh session ──"
$AB open http://localhost:3000 >/dev/null 2>&1; sleep 3
$AB eval "localStorage.clear()" >/dev/null 2>&1
$AB reload >/dev/null 2>&1; sleep 5
$AB screenshot "$OUT/v4-01-hero.png"
$AB eval "document.querySelector('img[alt=\"Breakfast that ends the morning crash\"]')?.scrollIntoView({block:'center'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v4-04-gallery.png"
$AB eval "document.querySelector('img[alt=\"The daily streak flame — your motivation engine\"]')?.scrollIntoView({block:'center'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v4-05-coach-section.png"
$AB eval "document.querySelector('#pricing')?.scrollIntoView({behavior:'instant'})" >/dev/null 2>&1; sleep 1.5
$AB screenshot "$OUT/v4-06-pricing.png"
$AB eval "window.scrollTo(0,0)" >/dev/null 2>&1; sleep 1

# start assessment — retry until view changes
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
echo "── assessment entered ──"

cr 'Fat Loss'; sleep 1
ref=$($AB snapshot 2>/dev/null | grep -iE 'textbox' | grep -oE 'ref=e[0-9]+' | head -1 | sed 's/ref=//')
$AB type "$ref" "sri lanka" >/dev/null 2>&1; sleep 1.2
cr 'Sri Lanka'; sleep 1
cr 'Continue'; sleep 1
cr 'Continue'; sleep 1
cr 'Continue'; sleep 1
cr 'Omnivore'; sleep 1
cr 'no allergies'; sleep 0.8
cr 'Continue'; sleep 1
cr 'Continue'; sleep 1
cr 'Male'; sleep 1
cr 'Continue'; sleep 1
cr '3–4 workouts'; sleep 1
cr 'Mixed'; sleep 1
cr 'Continue'; sleep 1
cr 'Moderate'; sleep 1
cr 'Continue'; sleep 1
cr 'Balanced'; sleep 1
cr '30 min'; sleep 0.8

click_ref 'Generate My Plan' || true; sleep 1
click_ref 'Continue' || true; sleep 0.8
click_ref 'Afternoon slump' || true; sleep 0.6
click_ref 'Continue' || true; sleep 0.6
click_ref 'Stressed' || true; sleep 0.4
click_ref 'Continue' || true; sleep 0.6
click_ref 'I run hot' || true; sleep 0.6
click_ref 'Bloating' || true; sleep 0.4
click_ref 'Continue' || true; sleep 0.6
click_ref 'Late screens' || true; sleep 0.4
click_ref 'Continue' || true; sleep 0.6
click_ref 'None' || true; sleep 0.6
click_ref 'Continue' || true; sleep 0.6
click_ref 'Fully healthy' || true; sleep 0.6
click_ref 'Sweets' || true; sleep 0.4
click_ref 'Generate My Plan' || click_ref 'Generate' || true
echo "── submitted ──"
$AB screenshot "$OUT/v4-08-generating.png"

for i in $(seq 1 12); do
  sleep 10
  if $AB snapshot 2>/dev/null | grep -qE 'Founding offers|Plan locked|Lifetime Founder'; then break; fi
done
$AB screenshot "$OUT/v4-09-paywall.png"
$AB snapshot 2>/dev/null | grep -iE 'Audit Engine|checks passed' | head -3

cr 'Founder Membership'; sleep 1
cr 'Unlock My Plan'; sleep 1
sleep 4
for i in 1 2 3 4 5; do
  if $AB snapshot 2>/dev/null | grep -qE 'Daily Coach|7-Day Plan'; then break; fi
  sleep 3
done
$AB screenshot "$OUT/v4-11-coach-tab.png"
echo "── coach tab checks ──"
$AB snapshot 2>/dev/null | grep -iE "Today's 3 moves|Hydration tracker|Daily check-in|CURRENT STREAK|Photo Log" | head -6

cr '⚡'; sleep 0.4
cr 'Good'; sleep 0.4
cr 'Log my check-in'; sleep 2.5
$AB screenshot "$OUT/v4-12-checkin-done.png"
echo "── check-in result ──"
$AB snapshot 2>/dev/null | grep -iE 'LOGGED TODAY|streak is safe|energy on day|Great mood|see you tomorrow' | head -4

$AB eval "document.querySelector('button[aria-label^=\"Glass 1 \"]')?.click(); document.querySelector('button[aria-label^=\"Glass 2 \"]')?.click(); document.querySelector('button[aria-label^=\"Glass 3 \"]')?.click(); 'water-ok'" 2>/dev/null
sleep 1

cr 'Meal Plan'; sleep 1.5
$AB screenshot "$OUT/v4-13-mealplan-sl.png"
echo "── sri lanka meals ──"
$AB snapshot 2>/dev/null | grep -oiE 'kola kenda|parippu|kiribath|hoppers|ambul thiyal|gotu kola' | sort -u | head -6

cr 'Vital Signals'; sleep 1.5
$AB screenshot "$OUT/v4-14-signals-report.png"

cr 'Daily Coach'; sleep 1.5
$AB screenshot "$OUT/v4-15-coach-final.png"

echo "── console errors ──"
$AB console 2>/dev/null | grep -iE '\[error\]' | tail -5

# ── photolog vision API test ──
echo "── photolog API test ──"
PID=$($AB eval "window.localStorage.getItem('ai-diet-architect-profile')" 2>/dev/null | tr -d '"')
echo "profile: $PID"
python3 - "$PID" <<'PYEOF'
import json, sys, urllib.request
pid = sys.argv[1]
from PIL import Image
import base64, io
im = Image.open('public/cinema/gallery-eve.jpg').convert('RGB')
im.thumbnail((560, 560))
buf = io.BytesIO()
im.save(buf, 'JPEG', quality=70)
b64 = 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()
req = urllib.request.Request('http://localhost:3000/api/photolog', data=json.dumps({'profileId': pid, 'image': b64}).encode(), headers={'Content-Type': 'application/json'})
r = urllib.request.urlopen(req, timeout=180)
j = json.loads(r.read())
print('analyzed:', j['analyzed'])
print('summary:', j['log']['aiSummary'])
print('kcal:', j['log']['calories'], 'P:', j['log']['protein'], 'C:', j['log']['carbs'], 'F:', j['log']['fat'])
print('verdict:', j['log']['verdict'])
PYEOF

echo "── VERIFY-ALL DONE ──"
