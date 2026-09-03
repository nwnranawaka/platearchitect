#!/bin/bash
# Full funnel walk: fresh onboarding → generating → paywall → dashboard
set -x
AB="agent-browser"

# fresh session
$AB eval "localStorage.clear()" >/dev/null 2>&1
$AB reload >/dev/null 2>&1; sleep 2
$AB find text "Build My Plan — Take the 15-Question Assessment" click 2>/dev/null; sleep 1

# Q1 goal
$AB find text "Fat Loss" click 2>/dev/null; sleep 0.8
# Q2 country
$AB find role textbox fill "japan" --name "Search countries" 2>/dev/null; sleep 0.5
$AB find text "Japan" click 2>/dev/null; sleep 0.5
$AB find role button click --name "Continue" 2>/dev/null; sleep 0.8
# Q3 city
$AB find role button click --name "Continue" 2>/dev/null; sleep 0.8
# Q4 weather
$AB find role button click --name "Continue" 2>/dev/null; sleep 0.8
# Q5 diet
$AB find text "Omnivore" click 2>/dev/null; sleep 0.8
# Q6 allergies
$AB find text "I have no allergies" click 2>/dev/null; sleep 0.4
$AB find role button click --name "Continue" 2>/dev/null; sleep 0.8
# Q7 age
$AB find role button click --name "Continue" 2>/dev/null; sleep 0.8
# Q8 gender
$AB find text "Male" click 2>/dev/null; sleep 0.8
# Q9 body
$AB find role button click --name "Continue" 2>/dev/null; sleep 0.8
# Q10 workout freq
$AB find text "Moderate · 3–4 workouts / week" click 2>/dev/null; sleep 0.8
# Q11 training style
$AB find text "Mixed" click 2>/dev/null; sleep 0.8
# Q12 sleep
$AB find role button click --name "Continue" 2>/dev/null; sleep 0.8
# Q13 stress
$AB find text "Moderate" click 2>/dev/null; sleep 0.8
# Q14 cycle skip
$AB find role button click --name "Continue" 2>/dev/null; sleep 0.8
# Q15 macro pref
$AB find text "Balanced" click 2>/dev/null; sleep 0.8
# Q16 cooking time → submit
$AB find text "30 min" click 2>/dev/null; sleep 0.5
$AB find role button click --name "Generate My Plan" 2>/dev/null

echo "SUBMITTED — timing generating screen"
date +%s
$AB screenshot /home/z/my-project/scripts/verify/fix-01-generating-early.png
sleep 12
$AB screenshot /home/z/my-project/scripts/verify/fix-02-generating-12s.png
sleep 12
date +%s
$AB snapshot 2>/dev/null | head -8
$AB screenshot /home/z/my-project/scripts/verify/fix-03-24s.png
sleep 10
$AB snapshot 2>/dev/null | head -8
$AB screenshot /home/z/my-project/scripts/verify/fix-04-34s.png
echo "WALK DONE"
