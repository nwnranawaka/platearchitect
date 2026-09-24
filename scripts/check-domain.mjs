// New-domain verification: health, brand surfaces, legal, manifest.
const BASE = 'https://platearchitect.com';
const r = async (p) => {
  try {
    const res = await fetch(BASE + p, { redirect: 'follow' });
    const t = await res.text().catch(() => '');
    return { status: res.status, t };
  } catch (e) { return { status: 0, t: String(e).slice(0, 80) }; }
};

const h = await r('/api/health');
console.log('health:', h.status, h.t.slice(0, 160));

const home = await r('/');
const title = home.t.match(/<title>([^<]*)<\/title>/)?.[1] ?? '(no title)';
const og = home.t.match(/property="og:title" content="([^"]*)"/)?.[1] ?? '(no og:title)';
const desc = home.t.match(/name="description" content="([^"]*)"/)?.[1] ?? '(no desc)';
const brandCount = (home.t.match(/AI Diet Architect/g) ?? []).length;
console.log('home:', home.status, '| title:', title.slice(0, 70));
console.log('  og:title:', og.slice(0, 70));
console.log('  meta desc:', desc.slice(0, 90));
console.log('  "AI Diet Architect" occurrences in HTML:', brandCount);

for (const p of ['/privacy', '/terms', '/disclaimer', '/manifest.webmanifest']) {
  const x = await r(p);
  const brand = (x.t.match(/AI Diet Architect/g) ?? []).length;
  console.log(p, x.status, x.t.length + 'b', '| old-brand mentions:', brand);
}
