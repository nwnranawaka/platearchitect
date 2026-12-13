import LegalShell from '@/components/legal/LegalShell';

export const metadata = {
  title: 'How Your Plan Is Checked · PlateArchitect',
  description: 'The 29 automated checks every PlateArchitect plan goes through — each check’s name, exact threshold, and source: Sri Lanka MoH FBDG 2021, WHO, DRI/AMDR, AND, ADA, AHA, ISSN, or our own internal rule.',
};

// The 29 rows below mirror AUDIT_CHECK_NAMES + the thresholds enforced in
// src/lib/audit-engine.ts (runDeterministicAudit). If a threshold changes
// there, change it here in the same commit — this page is the public claim.
export default function ChecksPage() {
  return (
    <LegalShell
      title="How Your Plan Is Checked"
      subtitle="Every plan goes through 29 automated checks before delivery. This page publishes each check’s name, its exact threshold, and where that threshold comes from — guideline by guideline, check by check."
      updated="13 December 2026"
      sections={[
        {
          heading: 'How to read this page',
          paragraphs: [
            'We do not claim PlateArchitect as a whole is "built on", certified by, or endorsed by any guideline body. That kind of blanket claim hides more than it says. Instead, each check below names its own source: the Sri Lanka Ministry of Health Food-Based Dietary Guidelines (FBDG) 2021, the World Health Organization (WHO), the Dietary Reference Intakes (DRI) and Acceptable Macronutrient Distribution Ranges (AMDR), the Academy of Nutrition and Dietetics (AND), the American Diabetes Association (ADA), the American Heart Association (AHA), the International Society of Sports Nutrition (ISSN) for athletes — or, where the threshold is our own engineering rule, it says "internal rule" plainly.',
            'Several checks test the plan against your personal targets (calories, protein, carbohydrate, fat). Those targets are computed from your assessment; the check then verifies the plan actually delivers them within the stated tolerance. The tolerance is our internal rule even where the underlying target draws on DRI/AMDR or ISSN ranges.',
            'A failed check triggers repair — portion rescaling, meal or day replacement from the verified recipe database, or regeneration — and the plan is re-checked. The check report travels with your plan so you can see the result. Checks reduce error; they cannot eliminate it, and they do not make a plan medical advice. See the Medical & AI Disclaimer (/disclaimer).',
            'Six checks (22–27) are signal checks: they only apply when you gave the matching Deep Health Scan signal. If you skipped the scan, those checks have nothing to test. Signal checks align food choices with what you reported; they do not diagnose or treat any condition.',
          ],
        },
        {
          heading: 'The 29 checks — name, threshold, source',
          table: {
            headers: ['# · Check', 'Threshold enforced', 'Source'],
            rows: [
              ['1 · Plan coverage (7 days)', 'Plan contains exactly 7 days.', 'Internal rule (product specification: a 7-day plan).'],
              ['2 · Meal completeness', 'Every day has at least 3 meals.', 'Internal rule; consistent with the regular-meal pattern in Sri Lanka MoH FBDG 2021.'],
              ['3 · Slot integrity', 'Every day includes breakfast, lunch and dinner slots.', 'Internal rule; meal pattern context: Sri Lanka MoH FBDG 2021.'],
              ['4 · Daily calorie band (±8%)', 'Each day’s calories are within ±8% of your daily calorie target.', 'Internal tolerance. The target itself is estimated from your assessment (energy-needs equations; DRI estimated energy requirement approach).'],
              ['5 · Protein band (≥90% target)', 'Each day delivers at least 90% of your daily protein target.', 'Internal tolerance. Protein targets draw on DRI (0.8 g/kg RDA floor) and, for training users, ISSN athlete ranges (about 1.4–2.0 g/kg/day).'],
              ['6 · Carbohydrate band (±15%)', 'Each day’s carbohydrate is within ±15% of your carbohydrate target.', 'Internal tolerance. Target setting references the AMDR for carbohydrate (45–65% of energy) unless you chose a low-carbohydrate pattern.'],
              ['7 · Fat band (±15%)', 'Each day’s fat is within ±15% of your fat target.', 'Internal tolerance. Target setting references the AMDR for fat (20–35% of energy); fat quality guidance follows WHO and AHA dietary guidance.'],
              ['8 · Fiber floor (≥18 g/day)', 'A day reporting fiber below 18 g is flagged. This is a minimum gate, not the goal: plans aim higher.', 'Internal floor, set below the WHO recommendation of at least 25 g/day of dietary fibre for adults and Sri Lanka MoH FBDG 2021 fibre-rich food guidance — the gap is deliberate headroom for lower-calorie plans, and check 26 raises the bar where gut signals are present.'],
              ['9 · Safe calorie floor (1200 F / 1500 M)', 'No day below 1,200 kcal (women) or 1,500 kcal (men); a breach is critical and blocks delivery until repaired.', 'AND dietetic practice: intakes below these levels are very-low-calorie territory requiring medical supervision. A floor is not a guarantee that the level is right for you personally — see the Disclaimer.'],
              ['10 · Protein floor (≥0.8 g/kg)', 'Daily protein at least 0.8 g per kg of your body weight.', 'DRI: the Recommended Dietary Allowance for protein in adults is 0.8 g/kg/day.'],
              ['11 · Protein ceiling (≤3.5 g/kg)', 'Daily protein no more than 3.5 g per kg of body weight.', 'Internal safety cap. For context, ISSN athlete guidance is about 1.4–2.0 g/kg/day; this ceiling sits well above recommended intakes and exists to catch computation errors, not as a target.'],
              ['12 · Macro-energy consistency', 'Calories implied by macros (protein ×4 + carbohydrate ×4 + fat ×9) within 15% of the day’s stated calories.', 'Internal arithmetic check using standard Atwater energy factors (DRI). Catches mislabelled meals.'],
              ['13 · Portion realism', 'No meal at 0 kcal; a single meal above 45% of the day’s calories is flagged.', 'Internal rule.'],
              ['14 · Cooking-time feasibility', 'No meal takes more than twice your stated cooking-time budget plus 10 minutes.', 'Internal rule, based on the cooking time you told us you have.'],
              ['15 · Allergen scan (synonym engine)', 'Zero matches for your declared allergens across meal names and ingredients, including synonyms and hidden sources (for example satay for peanut, whey/casein/ghee for dairy). A match is critical and the day is rebuilt.', 'AND food-allergy practice: strict avoidance of declared allergens. No scan is infallible — always read product labels (see Disclaimer).'],
              ['16 · Diet-compliance scan', 'Zero violations of your chosen pattern (vegan, vegetarian, pescatarian, halal) across meal names and ingredients. A violation is critical and the day is rebuilt.', 'Your stated requirement, enforced as a hard rule; pattern definitions follow AND vegetarian/vegan position guidance where applicable.'],
              ['17 · Keto carbohydrate cap', 'On a keto pattern, daily carbohydrate no more than 50 g.', 'ADA nutrition guidance defines very-low-carbohydrate eating as under about 50 g/day; the cap enforces the pattern you selected. Keto is not suitable for everyone — see the Disclaimer.'],
              ['18 · Hydration target sanity', 'Water target between 0.5× and 2× of 35 ml per kg body weight.', 'Internal sanity band around a 35 ml/kg starting point, adjusted for heat; DRI adequate-intake values for total water are the reference context. Thirst, climate and medical conditions override any formula.'],
              ['19 · Target safety vs BMR floor', 'Your daily calorie target must not fall below 1.05× your estimated basal metabolic rate (Mifflin–St Jeor); a breach is critical.', 'Internal safety rule using the Mifflin–St Jeor equation endorsed in AND energy-assessment practice. Prevents targets set below basic metabolic needs.'],
              ['20 · Variety scan (no repetition)', 'No single meal appears more than twice across the 7 days.', 'Internal rule; dietary variety is a core Sri Lanka MoH FBDG 2021 and WHO healthy-diet principle.'],
              ['21 · Micronutrient proxy (plant diversity)', 'At least 6 meals, and at least 30% of all meals, include plant-forward ingredients (vegetables, fruit, legumes, whole plant foods).', 'Internal proxy threshold for the WHO and Sri Lanka MoH FBDG 2021 guidance to eat a variety of vegetables, fruit and legumes daily. It is a proxy, not a micronutrient assay.'],
              ['22 · Signal: omega-3 coverage (mood protocol)', 'If you reported low/flat mood or mood swings (and your diet allows fish): at least 2 fatty-fish or omega-3 meals in the week.', 'AHA dietary guidance recommends about 2 servings of oily fish per week for general cardiovascular health. Applied here as food-choice alignment with your reported signal — not a treatment for mood conditions.'],
              ['23 · Signal: iron-forward coverage (fatigue/anemia)', 'If you reported anaemia or all-day fatigue: at least 3 iron-rich meals in the week (for example lentils, beans, spinach, red meat, tofu, sesame).', 'DRI iron requirements and Sri Lanka MoH FBDG 2021 iron-rich food guidance; the 3-meal threshold is our internal rule. Anaemia needs medical diagnosis — food alignment is not treatment.'],
              ['24 · Signal: thermal alignment (body heat × weather)', 'If you run hot (signal × weather): no more than 2 spicy meals in the week. If you run cold: at least 2 warming-format meals (soups, stews, curries, roasts).', 'Internal personalisation rule based on your reported preference and local weather. No clinical guideline source — comfort alignment only.'],
              ['25 · Signal: dinner load (reflux rule)', 'If you reported heartburn/reflux: dinner is no more than 40% of the day’s calories.', 'AND dietetic practice for reflux (smaller evening meals); the 40% threshold is our internal rule.'],
              ['26 · Signal: fiber ramp (gut protocol)', 'If you reported irregular digestion, IBS/GERD or high cholesterol: the week averages at least 22 g fiber/day, ramping toward 25 g+.', 'WHO recommends at least 25 g/day dietary fibre; AND guidance supports gradual fibre increases for gut tolerance. The 22 g average is our internal ramp threshold.'],
              ['27 · Signal: deficit guard (long-haul recovery)', 'If you reported long-haul recovery: calorie target at least 1.3× estimated BMR (maintenance territory, not a deficit).', 'Internal safety rule (Mifflin–St Jeor BMR, as check 19): recovery periods should not run an energy deficit.'],
              ['28 · Portion completeness (quantities present)', 'Every meal carries ingredient quantities (amounts you can actually cook to); a meal with no quantities fails.', 'Internal rule. A plan you cannot portion is not a plan.'],
              ['29 · Meal-role validity (hard matrix + culture pack)', 'Every dish must fit its slot (a condiment, leafy side or drink cannot stand alone as a meal; snacks must be snack-class dishes), and local-cuisine users receive dishes from their country’s verified culture pack.', 'Internal validity matrix; local-food emphasis follows Sri Lanka MoH FBDG 2021 for Sri Lankan users and equivalent local-food principles elsewhere.'],
            ],
          },
        },
        {
          heading: 'Sources referenced above',
          bullets: [
            'Sri Lanka Ministry of Health — Food-Based Dietary Guidelines for Sri Lankans (FBDG), 2021: meal patterns, variety, local and fibre-rich foods, iron-rich foods.',
            'World Health Organization (WHO) — healthy diet guidance: at least 25 g/day dietary fibre for adults, variety of vegetables, fruit and legumes, fat quality.',
            'National Academies Dietary Reference Intakes (DRI) and Acceptable Macronutrient Distribution Ranges (AMDR): protein RDA 0.8 g/kg/day; carbohydrate 45–65% and fat 20–35% of energy; Atwater energy factors; water adequate intake.',
            'Academy of Nutrition and Dietetics (AND): dietetic practice for very-low-calorie thresholds, food-allergy avoidance, vegetarian/vegan patterns, reflux meal sizing, fibre ramping, and Mifflin–St Jeor energy assessment.',
            'American Diabetes Association (ADA): nutrition guidance, including the very-low-carbohydrate definition (under about 50 g/day) behind the keto cap.',
            'American Heart Association (AHA): dietary guidance, including about 2 servings of oily fish per week and fat quality.',
            'International Society of Sports Nutrition (ISSN): protein and exercise position guidance for athletes (about 1.4–2.0 g/kg/day), used in target setting for training users.',
            'Internal rules are labelled as such in the table. They are our engineering thresholds — tolerances, caps, proxies and personalisation rules — and are not presented as guideline recommendations.',
          ],
        },
        {
          heading: 'What the checks cannot do',
          paragraphs: [
            'The checks verify arithmetic, thresholds, declared-allergen and diet-pattern compliance, and signal alignment. They cannot verify that a restaurant or packaged product matches its label, that an ingredient is safe for your individual medical situation, or that a plan will produce a particular result. That is why the Medical & AI Disclaimer (/disclaimer) matters, why you should read labels, and why a qualified healthcare professional who knows your history outranks any app — including this one.',
            'Questions about a check on your plan: WhatsApp +94 72 956 7777 · support@platearchitect.com.',
          ],
        },
      ]}
    />
  );
}
