// ═══════════════════════════════════════════════════════════════
// RENDERED-SURFACE AUDIT — what previous audits missed:
//   1. every image/asset actually loads (server HTML + JS-bundle refs)
//   2. Sinhala pages carry no unexpected English visible copy
//   3. every internal link resolves
//   4. SEO/PWA files (robots, sitemap, manifest, icons) resolve
// Run after every deploy: node scripts/audit-surface.mjs
// ═══════════════════════════════════════════════════════════════
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${detail ? ' | ' + detail : ''}`);
};
const fetchT = async (u, opts) => {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 15000);
  try { return await fetch(u, { redirect: 'follow', ...opts, signal: ac.signal }); }
  finally { clearTimeout(t); }
};

// ── 1. pages ──
const PAGES = ['/?geo=global', '/lk', '/privacy', '/terms', '/disclaimer'];
const htmls = {};
for (const p of PAGES) {
  const r = await fetchT(BASE + p);
  htmls[p] = await r.text();
  check(`page ${p} → 200`, r.status === 200 && r.url.includes(new URL(p, BASE).pathname), `${r.status} → ${r.url.replace(BASE, '')}`);
}

// ── 2. images: server-rendered + every /cinema//icons/og ref inside chunks ──
const assetRefs = new Set();
for (const p of PAGES) {
  const html = htmls[p];
  for (const m of html.matchAll(/(?:src|content|href)="(\/[^"]+\.(?:jpe?g|png|webp|svg|avif))"/g)) assetRefs.add(m[1]);
  const chunks = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\s]+?\.js/g)].map((m) => m[0]))];
  let js = '';
  for (const c of chunks) js += await (await fetchT(BASE + c)).text();
  for (const m of js.matchAll(/"(\/(?:cinema|icons|og-banner)[^"]*?\.(?:jpe?g|png|webp|svg|avif))"/g)) assetRefs.add(m[1]);
}
check('image assets referenced', assetRefs.size > 0, `${assetRefs.size} unique`);
for (const a of [...assetRefs].sort()) {
  const r = await fetchT(BASE + a);
  const ct = r.headers.get('content-type') ?? '';
  check(`asset ${a}`, r.status === 200 && ct.startsWith('image/'), `${r.status} ${ct.split(';')[0]}`);
}

// ── 3. /lk server-rendered images (the fix this harness guards) ──
const lkImgs = (htmls['/lk'].match(/<img\b/g) ?? []).length;
check('LK landing renders images server-side', lkImgs >= 5, `${lkImgs} <img> in served HTML`);

// ── 4. internal links resolve ──
const links = new Set();
for (const p of PAGES) {
  for (const m of htmls[p].matchAll(/href="(\/[^"#]*)"/g)) links.add(m[1]);
}
check('internal links found', links.size > 0, `${links.size} unique`);
for (const l of [...links].sort()) {
  const r = await fetchT(BASE + l);
  check(`link ${l}`, r.status === 200, `${r.status}`);
}

// ── 5. Sinhala language-mixing on /lk ──
const ALLOWED_EN = new Set([
  'plate', 'architect', 'english', 'ai', 'nasm', 'pcos', 'bmr', 'tdee', 'usd', 'us', 'lkr',
  'google', 'facebook', 'whatsapp', 'sampath', 'bank', 'geniuzlab', 'business', 'savings',
  'stripe', 'ref', 'email', 'apps', 'app', 'receipt', 'screenshot', 'upgrade', 'founder',
  'discount', 'launch', 'access', 'sugar', 'crash', 'desk', 'meeting', 'gym', 'calories', 'macros',
  'protein', 'family', 'multiplier', 'fast', 'fat', 'loss', 'instant', 'check', 'checks', 'gate',
  'gates', 'coach', 'smart', 'demo', 'trial', 'review', 'free', 'safe', 'zero', 'bio', 'tracking',
  'metabolic', 'starvation', 'floor', 'no', 'safety', 'auditor', 'adaptive', 'biocoach', 'muscle',
  'try', 'it', 'to', 'your', 'is', 'on', 'in', 'not',

  'lifetime', 'monthly', 'and', 'of', 'the', 'for', 'a', 'is',
  'platearchitect', 'product', 'sri', 'lanka', 'th', 'floor', 'galle', 'road', 'colombo', 'kirulapona', 'branch',
  'year-end', 'yearend', 'annual', 'special', 'offer', 'reel', 'build', 'wall', 'founders\'', 'who', 'acsm', 'dec', 'ncd', 'slhas', 'steps', 'off', 'rs',
]);
const stripHtml = (h) =>
  h.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
   .replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
const lkText = stripHtml(htmls['/lk']);
const runs = lkText.match(/[A-Za-z][A-Za-z'’\-]*(?:\s+[A-Za-z][A-Za-z'’\-]*){2,}/g) ?? [];
const suspicious = [...new Set(runs.map((s) => s.trim()).filter((s) =>
  s.length > 8 && s.toLowerCase().split(/\s+/).some((w) => !ALLOWED_EN.has(w.replace(/[^a-z']/gi, ''))),
))];
if (suspicious.length) for (const s of suspicious.slice(0, 20)) console.log('   · stray EN:', JSON.stringify(s.slice(0, 90)));
check('LK visible copy has no stray English', suspicious.length === 0, `${suspicious.length} run(s)`);

// EN page must not contain Sinhala script (catches copy-paste leaks)
const enSinhala = (htmls['/?geo=global'].match(/[\u0D80-\u0DFF]/g) ?? []).length;
check('EN landing has no Sinhala chars', enSinhala === 0, `${enSinhala} char(s)`);

// ── 6. SEO/PWA files ──
for (const f of ['/robots.txt', '/sitemap.xml', '/manifest.webmanifest']) {
  const r = await fetchT(BASE + f);
  check(`file ${f}`, r.status === 200, `${r.status} ${(r.headers.get('content-type') ?? '').split(';')[0]}`);
}
const sm = htmls['/sitemap.xml'] ??= await (await fetchT(BASE + '/sitemap.xml')).text();
const smLocs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check('sitemap has both locales', smLocs.some((l) => l.endsWith('/lk')) && smLocs.some((l) => l.replace(/\/$/, '').endsWith('platearchitect.com')) || smLocs.some((l) => l.endsWith('.com/')), smLocs.join(', '));
const manifest = JSON.parse(await (await fetchT(BASE + '/manifest.webmanifest')).text());
for (const icon of manifest.icons ?? []) {
  const r = await fetchT(BASE + icon.src);
  check(`manifest icon ${icon.src}`, r.status === 200, `${r.status}`);
}

// ── 7. health ──
const health = await (await fetchT(BASE + '/api/health')).json();
check('api health ok', health?.ok === true && health?.checks?.recipes >= 147, `recipes=${health?.checks?.recipes}, stripe=${health?.checks?.stripe}`);

const fails = results.filter((x) => !x.ok);
console.log(`\n${results.length - fails.length}/${results.length} PASS`);
process.exit(fails.length ? 1 : 0);
