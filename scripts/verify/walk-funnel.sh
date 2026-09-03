#!/bin/bash
# Automated E2E walk of the 15-question funnel
set -x
AB="agent-browser"

# reload page (pick up city auto-fill patch via HMR)
$AB reload >/dev/null 2>&1; sleep 2

# Q1 — goal (click Fat Loss, auto-advances)
$AB find text "Fat Loss" click 2>/dev/null; sleep 1

# Q2 — country: search & pick Japan, then Continue
$AB find role textbox fill "japan" --name "Search countries" 2>/dev/null || $AB snapshot -i | grep -o '@e[0-9]*' | head -1
$AB snapshot -i | grep -i japan | head -2
$AB find text "Japan" click 2>/dev/null; sleep 0.5
$AB find role button click --name "Continue" 2>/dev/null; sleep 1

# Q3 — city (auto-filled Tokyo) → Continue
$AB find role button click --name "Continue" 2>/dev/null; sleep 1

# Q4 — weather sync screen → Continue
$AB find role button click --name "Continue" 2>/dev/null; sleep 1

# Q5 — diet: Omnivore (auto-advance)
$AB find text "Omnivore" click 2>/dev/null; sleep 1

# Q6 — allergies: none → Continue
$AB find text "I have no allergies" click 2>/dev/null; sleep 0.4
$AB find role button click --name "Continue" 2>/dev/null; sleep 1

# Q7 — age → Continue
$AB find role button click --name "Continue" 2>/dev/null; sleep 1

# Q8 — gender: Male (auto)
$AB find text "Male" click 2>/dev/null; sleep 1

# Q9 — body metrics → Continue
$AB find role button click --name "Continue" 2>/dev/null; sleep 1

# Q10 — workout frequency: Moderate (auto)
$AB find text "Moderate · 3–4 workouts / week" click 2>/dev/null; sleep 1

# Q11 — training style: Mixed (auto)
$AB find text "Mixed" click 2>/dev/null; sleep 1

# Q12 — sleep → Continue
$AB find role button click --name "Continue" 2>/dev/null; sleep 1

# Q13 — stress: Moderate (auto)
$AB find text "Moderate" click 2>/dev/null; sleep 1

# Q14 — cycle (skipped panel) → Continue
$AB find role button click --name "Continue" 2>/dev/null; sleep 1

# Q15 — macro pref: Balanced (auto)
$AB find text "Balanced" click 2>/dev/null; sleep 1

# Q16 — cooking time: 30 min → Generate My Plan
$AB find text "30 min" click 2>/dev/null; sleep 0.6
$AB find role button click --name "Generate My Plan" 2>/dev/null; sleep 1
$AB screenshot /home/z/my-project/scripts/verify/03-after-submit.png
echo "WALK DONE"
