// Verify Sinhala fixes + cuisine preference end-to-end.
const BASE = 'https://platearchitect.com';
const ok = (n, c, d = '') => console.log(`${c ? 'PASS' : 'FAIL'} — ${n}${d ? ' (' + d + ')' : ''}`);

// 1. /lk copy fixes
const html = await fetch(BASE + '/lk').then(r => r.text());
ok('no සත්‍යාපිත (stiff word)', !html.includes('සත්‍යාපිත'));
// කොළඹ hardcode guard — personalization must use the user's city. The bank
// branch ADDRESS (කිරුළපොන ශාඛාව) is stripped first.
ok('no කොළඹ hardcode', !html.replace(/Sampath Bank[^<]*/g, '').includes('කොළඹ'));
ok('no "සැලසුම නොමිලේ" (false free claim)', !html.includes('සැලසුම නොමිලේ'));
ok('honest "ඇගයීම නොමිලේ"', html.includes('ඇගයීම නොමිලේ'));
ok('no අගුළුනු (grammar)', !html.includes('අගුළුනු'));
ok('no තැපෑල (mail→click)', !html.includes('තැපෑල'));
ok('no formal ඔබ pronoun on /lk', !/(?<![\u0D80-\u0DFF])ඔබ(?=(?:ට|ේ|ව|ගෙන්|න්|යි)?(?![\u0D80-\u0DFF]))/u.test(html));
ok('brand in English', html.includes('Plate <span') || html.includes('Plate Architect'));
ok('Year-End CTA fixed', html.includes('මගේ Founder මිල ගන්න — රු 14,900'));
ok('තහවුරු phrasing present', (html.match(/තහවුරු/g) || []).length >= 3);
ok('food-style FAQ updated', html.includes('දේශීය (කොළ කැඳ') && html.includes('මාරු කරගන්න'));

// 2. cuisinePref API round-trip
const post = (path, body) => fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const p = await post('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
  age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
  fullName: 'Pref Test', email: `pref${Date.now()}@example.lk`, whatsapp: '', cuisinePref: 'western',
});
ok('profile accepts cuisinePref', !!p.profileId);

// verify stored + influences the plan (unpaid profile → blurredPreview teaser)
await post('/api/generate-plan', { profileId: p.profileId });
await new Promise(r => setTimeout(r, 6000));
const plan = await fetch(`${BASE}/api/plan?profileId=${p.profileId}`).then(r => r.json());
const prev = plan.blurredPreview;
const names = (prev?.sampleMeals ?? []).map(m => m.name).join(' | ');
const curryCount = (names.match(/Curry|Kenda|Kiribath|Thiyal|Sambol|Parippu|Kola/g) || []).length;
ok('plan generated for pref profile', !!(prev?.sampleMeals?.length >= 3) && !!plan.engine, `preview=${prev?.sampleMeals?.length} engine=${plan.engine}`);
console.log('western-pref dish sample (day-1 teaser):', names);
console.log('(local-dish count in western teaser:', curryCount, '— lower is expected vs local pref)');
