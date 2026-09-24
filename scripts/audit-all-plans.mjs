// INDEPENDENT PLAN AUDIT — cross-checks the live DB against NASM/ACSM math.
// Deliberately re-implements the standards from published references instead of
// importing src/lib, so a bug in the app's engine cannot hide behind itself.
// Usage: node scripts/audit-all-plans.mjs
import { readFileSync } from 'node:fs';

const profiles = JSON.parse(readFileSync('.audit-profiles.json', 'utf8'))[0].results;
const plans = JSON.parse(readFileSync('.audit-plans.json', 'utf8'))[0].results;

// ── NASM CNC / ACSM reference constants ──
const ACTIVITY = { sedentary: 1.2, '1_2': 1.375, '3_4': 1.55, '5_6': 1.725, athlete: 1.9 };
const bmr = (a) => {
  const base = 10 * a.weightKg + 6.25 * a.heightCm - 5 * a.age;
  return Math.round(a.gender === 'male' ? base + 5 : base - 161);
};
const SPLIT = {
  balanced: { p: 0.30, c: 0.40, f: 0.30 }, high_protein: { p: 0.42, c: 0.30, f: 0.28 },
  low_carb: { p: 0.38, c: 0.20, f: 0.42 }, keto: { p: 0.28, c: 0.05, f: 0.67 },
};
const GOAL_SPLIT = { fat_loss: { p: 0.40, c: 0.32, f: 0.28 }, muscle_gain: { p: 0.30, c: 0.45, f: 0.25 }, maintenance: { p: 0.30, c: 0.40, f: 0.30 } };

// Independent recompute of the app's documented target logic (no deep-scan deltas;
// those are flagged as "signal-adjusted" when stored differs).
function recomputeTargets(a) {
  const B = bmr(a);
  const T = Math.round(B * (ACTIVITY[a.workoutFreq] ?? 1.55));
  let target = a.goal === 'fat_loss' ? Math.round(T * 0.8) : a.goal === 'muscle_gain' ? Math.round(T * 1.1) : T;
  target = Math.max(target, Math.round(B * 1.1));
  if (a.cyclePhase === 'luteal' || a.cyclePhase === 'menstrual') target += 80;
  const pref = a.macroPref;
  const split = pref === 'keto' || pref === 'low_carb' || pref === 'high_protein' ? SPLIT[pref] : (GOAL_SPLIT[a.goal] ?? SPLIT.balanced);
  let protein = Math.round((target * split.p) / 4);
  let fat = Math.round((target * split.f) / 9);
  let carbs = Math.round((target * split.c) / 4);
  const floor = a.weightKg * (a.diet === 'vegan' ? 1.5 : a.goal === 'fat_loss' ? 1.8 : a.goal === 'muscle_gain' ? 2.0 : 1.6)
    + ((a.sleepHours < 6 || a.stressLevel === 'high') ? a.weightKg * 0.2 : 0);
  if (protein < floor) { protein = Math.round(floor); }
  const cap = a.weightKg * (a.diet === 'vegan' ? 1.7 : a.goal === 'muscle_gain' ? 2.0 : 2.2)
    + ((a.sleepHours < 6 || a.stressLevel === 'high') ? a.weightKg * 0.2 : 0);
  if (protein > cap) protein = Math.round(cap);
  if (pref === 'keto' || a.diet === 'keto') carbs = Math.min(carbs, 30);
  return { B, T, target, protein, carbs, fat };
}

// ── Independent compliance regexes ──
const DIET_RE = {
  vegan: /\bmeat\b|beef|pork|chicken|turkey|veal|lamb|goat\b|bacon|\bham\b|sausage|salami|steak|liver|gelatin|\bfish\b|salmon|tuna|shrimp|anchov|sardine|mackerel|\bmilk\b|cheese|yog?urt|ghee|whey|casein|\begg(s)?\b(?!plant)|honey|lard|tallow/i,
  vegetarian: /\bmeat\b|beef|pork|chicken|turkey|veal|lamb|bacon|\bham\b|sausage|salami|steak|liver|gelatin|\bfish\b|salmon|tuna|shrimp|anchov|sardine|mackerel|lard/i,
  pescatarian: /\bmeat\b|beef|pork|chicken|turkey|veal|lamb|bacon|\bham\b|sausage|steak|liver|gelatin|lard/i,
  halal: /pork|bacon|\bham\b|gelatin|lard|prosciutto|salami|pepperoni|chorizo|alcohol|\bwine\b|\bbeer\b|\brum\b|brandy|whisk(e)?y|vodka|\bgin\b|liqueur|mirin|\bsake\b|tequila/i,
};
const ALLERGEN_RE = {
  peanut: /peanut|groundnut|arachis|satay|kacang/i,
  'tree nuts': /almond|hazelnut|walnut|cashew|pecan|pistachio|macadamia|marzipan|nut\s?(butter|milk)/i,
  dairy: /\bmilk\b|cheese|yog?urt|ghee|whey|casein|paneer|kefir|mozzarella|feta|parmesan|cheddar|halloumi|ricotta|\bcream\b|custard/i,
  eggs: /\begg(s)?\b(?!plant)|mayonn(ais)e|\bmayo\b|meringue|omelet|omelette|frittata|hollandaise|aioli/i,
  gluten: /\bwheat\b|barley|\brye\b|spelt|farro|bulgur|couscous|semolina|\bbread|pasta|noodle|\bflour\b|soy sauce|tortilla|\bpita\b|\bnaan\b|\broti\b|seitan|breadcrumb|cracker|biscuit|\boats?\b|dumpling|bun\b/i,
  soy: /\bsoy\b|soya|tofu|tempeh|edamame|\bmiso\b|natto/i,
  fish: /\bsalmon\b|\btuna\b|\bcod\b|tilapia|\bfish\b|mackerel|sardine|anchov|trout|snapper|halibut|ceviche|sushi|fish sauce/i,
  shellfish: /shrimp|prawn|\bcrab\b|lobster|clam|mussel|oyster|scallop|squid|calamari|octopus|crayfish/i,
  sesame: /sesame|tahini|za'?atar/i,
};

const pct = (x) => `${(x * 100).toFixed(0)}%`;
// plant-derived dairy look-alikes must not trip the vegan/dairy gates
// (same normalization the app's audit engine got in Task 15)
const PLANT_PRODUCT_RE = /(?:almond|coconut|oat|soy|cashew|hemp|flax|rice|macadamia|pistachio|walnut|pecan|sunflower|pumpkin\s?seed|tiger\s?nut)\s+(milk|butter|yog?urt|cream|kefir)/gi;
const mealText = (m) => [m.name, m.localName ?? '', ...(m.ingredients ?? []).map((i) => `${i.item} ${i.amount}`)]
  .join(' · ')
  .replace(PLANT_PRODUCT_RE, 'plant-product');
let totalIssues = 0;
const perPlan = [];
const failAgg = new Map();

for (const p of profiles) {
  const planRow = plans.find((m) => m.profileId === p.id);
  if (!planRow) { perPlan.push({ id: p.id, name: `${p.goal}/${p.country}`, note: 'NO PLAN ROW' }); continue; }
  const plan = JSON.parse(planRow.planJson);
  const audit = planRow.auditJson ? JSON.parse(planRow.auditJson) : null;
  const t = recomputeTargets(p);
  const days = plan.days ?? [];
  const issues = [];
  const fail = (sev, code, msg) => { issues.push({ sev, code, msg }); failAgg.set(code, (failAgg.get(code) ?? 0) + 1); };

  // ── target verification (independent recompute vs stored) ──
  const calDev = Math.abs(t.target - p.targetCalories) / Math.max(1, p.targetCalories);
  if (calDev > 0.03) fail('info', 'TARGET_DELTA', `stored target ${p.targetCalories} vs recomputed ${t.target} (${pct(calDev)} — deep-signal adjust or engine drift)`);
  if (Math.abs(t.B - p.bmr) > Math.max(3, p.bmr * 0.02)) fail('major', 'BMR_MISMATCH', `stored BMR ${p.bmr} vs Mifflin-St Jeor ${t.B}`);

  // ── structure ──
  if (days.length !== 7) fail('critical', 'COVERAGE', `${days.length} days`);
  for (const d of days) {
    if (d.meals.length < 3) fail('major', 'MEALS', `day ${d.day}: ${d.meals.length} meals`);
    const slots = new Set(d.meals.map((m) => m.slot));
    for (const s of ['breakfast', 'lunch', 'dinner']) if (!slots.has(s)) fail('major', 'SLOTS', `day ${d.day} missing ${s}`);
    // ── NASM energy bands ──
    const dev = Math.abs(d.totals.calories - p.targetCalories) / Math.max(1, p.targetCalories);
    if (dev > 0.08) fail('major', 'CAL_BAND', `day ${d.day}: ${d.totals.calories} vs ${p.targetCalories} kcal (${pct(dev)})`);
    if (d.totals.calories > 0 && d.totals.calories < (p.gender === 'female' ? 1200 : 1500)) fail('critical', 'CAL_FLOOR', `day ${d.day}: ${d.totals.calories} kcal below safe floor`);
    // ── macro bands ──
    if (d.totals.protein < p.proteinTarget * 0.9) fail('major', 'PROT_BAND', `day ${d.day}: P${d.totals.protein} vs ${p.proteinTarget}g`);
    if (d.totals.carbs > 0 && Math.abs(d.totals.carbs - p.carbTarget) / p.carbTarget > 0.15) fail('minor', 'CARB_BAND', `day ${d.day}: C${d.totals.carbs} vs ${p.carbTarget}g`);
    if (d.totals.fat > 0 && Math.abs(d.totals.fat - p.fatTarget) / p.fatTarget > 0.15) fail('minor', 'FAT_BAND', `day ${d.day}: F${d.totals.fat} vs ${p.fatTarget}g`);
    // ── ACSM safety g/kg ──
    const gkg = d.totals.protein / p.weightKg;
    if (gkg > 3.5) fail('major', 'PROT_CEIL', `day ${d.day}: ${gkg.toFixed(1)} g/kg > 3.5 ACSM ceiling`);
    // ── macro math ──
    const macroKcal = d.totals.protein * 4 + d.totals.carbs * 4 + d.totals.fat * 9;
    if (d.totals.calories > 0 && Math.abs(macroKcal - d.totals.calories) / d.totals.calories > 0.15)
      fail('minor', 'MACRO_MATH', `day ${d.day}: 4P+4C+9F=${Math.round(macroKcal)} vs stated ${d.totals.calories}`);
    // ── meal sums vs day totals ──
    const sum = d.meals.reduce((acc, m) => acc + m.calories, 0);
    if (Math.abs(sum - d.totals.calories) > Math.max(6, d.totals.calories * 0.02))
      fail('major', 'SUM_MISMATCH', `day ${d.day}: meals sum ${sum} vs totals ${d.totals.calories}`);
    for (const m of d.meals) {
      if (!(m.calories > 0)) fail('major', 'PORTION', `day ${d.day} "${m.name}" ${m.calories} kcal`);
      if (m.calories > p.targetCalories * 0.45) fail('minor', 'PORTION_BIG', `day ${d.day} "${m.name}" ${pct(m.calories / p.targetCalories)} of day`);
      if (m.prepMinutes > p.cookingTime * 2 + 10) fail('minor', 'COOK_TIME', `day ${d.day} "${m.name}" ${m.prepMinutes}min > budget ${p.cookingTime}`);
    }
    if (d.totals.fiber > 0 && d.totals.fiber < 18) fail('minor', 'FIBER', `day ${d.day}: ${d.totals.fiber}g fiber`);
  }
  // ── variety ──
  const names = days.flatMap((d) => d.meals.map((m) => m.name.toLowerCase().trim()));
  const rep = names.filter((n, i) => names.indexOf(n) !== i);
  const uniqRep = [...new Set(rep)];
  for (const n of uniqRep) {
    const c = names.filter((x) => x === n).length;
    if (c > 2) fail('minor', 'REPEAT', `"${n}" ×${c}/week`);
  }
  // ── diet compliance (independent regexes) ──
  const dRe = DIET_RE[p.diet];
  if (dRe) {
    for (const d of days) for (const m of d.meals) {
      const text = mealText(m);
      if (dRe.test(text)) fail('critical', 'DIET_VIOLATION', `day ${d.day} "${m.name}" vs ${p.diet}`);
    }
  }
  // ── allergen scan ──
  const allergies = JSON.parse(p.allergies || '[]');
  for (const d of days) for (const m of d.meals) {
    const text = mealText(m);
    for (const al of allergies) {
      const re = ALLERGEN_RE[al.toLowerCase()] ?? null;
      if ((re && re.test(text)) || (!re && al.length > 2 && text.toLowerCase().includes(al.toLowerCase())))
        fail('critical', 'ALLERGEN', `day ${d.day} "${m.name}" may contain ${al}`);
    }
  }
  // ── embedded audit report sanity ──
  if (!audit) fail('major', 'NO_AUDIT', 'plan shipped without an audit report');
  else {
    if (audit.checksTotal !== 27) fail('info', 'AUDIT_TOTAL', `checksTotal=${audit.checksTotal}`);
    const detFails = new Set((audit.deterministic?.issues ?? []).map((i) => i.code)).size;
    // code-level: checksPassed = 27 - failed checks; we approximate with distinct codes
    if (audit.passed === false && audit.score > 85) fail('info', 'AUDIT_FLAG', `passed=false but score ${audit.score}`);
  }

  // ── NASM/ACSM alignment summary for this profile ──
  const deficitPct = (t.T - t.target) / t.T;
  const gkg = (p.proteinTarget / p.weightKg);
  const fatPct = (p.fatTarget * 9) / p.targetCalories;
  perPlan.push({
    id: p.id.slice(-6), profile: `${p.goal} · ${p.diet} · ${p.macroPref} · ${p.gender[0]}${p.age}y ${p.weightKg}kg`,
    engine: planRow.engine, paid: p.isPaid ? 'paid' : 'free',
    targets: `TDEE ${t.T} → ${p.targetCalories} kcal (deficit ${pct(deficitPct)}) · P ${p.proteinTarget}g (${gkg.toFixed(1)}/kg) · F ${pct(fatPct)} kcal`,
    audit: audit ? `${audit.checksPassed}/${audit.checksTotal} · score ${audit.score} · ai:${audit.aiAudit}` : 'none',
    issues,
  });
  totalIssues += issues.filter((i) => i.sev !== 'info').length;
}

// ── report ──
for (const p of perPlan) {
  console.log(`\n=== ${p.profile} [${p.engine}/${p.paid}] plan#${p.id} ===`);
  if (p.note) { console.log('  ' + p.note); continue; }
  console.log('  targets: ' + p.targets);
  console.log('  app audit: ' + p.audit);
  if (!p.issues.length) console.log('  independent audit: CLEAN');
  else for (const i of p.issues) console.log(`  [${i.sev.toUpperCase()}] ${i.code}: ${i.msg}`);
}
console.log('\n──────── SUMMARY ────────');
console.log('profiles:', profiles.length, '| plans:', plans.length, '| independent issues (non-info):', totalIssues);
console.log('issue codes:', JSON.stringify([...failAgg.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`)));
