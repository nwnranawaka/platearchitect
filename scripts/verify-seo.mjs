// Post-deploy SEO verification + IndexNow ping (Bing, Yandex, Seznam, Naver).
const KEY = 'acdbfb483b6f6baf554079ad9872475f';
const SITE = 'https://platearchitect.com';

const checks = [
  ['GSC verification file', '/google13f7c94c60f34202.html', (t) => t.includes('google-site-verification')],
  ['robots.txt', '/robots.txt', (t) => t.includes('Sitemap: ' + SITE)],
  ['sitemap.xml', '/sitemap.xml', (t) => t.includes('<loc>https://platearchitect.com/</loc>')],
  ['IndexNow key file', '/' + KEY + '.txt', (t) => t.trim() === KEY],
  ['OG banner', '/og-banner.jpg', () => true],
];
for (const [name, path, test] of checks) {
  const r = await fetch(SITE + path);
  const ok = r.ok && (r.headers.get('content-type')?.startsWith('image/') || test(await r.text()));
  console.log((ok ? 'PASS' : 'FAIL') + ' — ' + name + ' (' + r.status + ')');
}

const home = await fetch(SITE).then((r) => r.text());
const meta = {
  ogImage: home.includes('property="og:image" content="https://platearchitect.com/og-banner.jpg"'),
  twitterLarge: home.includes('name="twitter:card" content="summary_large_image"'),
  canonical: home.includes('rel="canonical" href="https://platearchitect.com/"'),
  jsonLd: home.includes('application/ld+json') && home.includes('"@type":"SoftwareApplication"'),
  title: (home.match(/<title>([^<]*)<\/title>/) || [])[1]?.slice(0, 70),
};
console.log('home meta:', JSON.stringify(meta));

// IndexNow submit — instant crawl queue for Bing/Yandex/Seznam/Naver
const body = JSON.stringify({
  host: 'platearchitect.com',
  key: KEY,
  keyLocation: `${SITE}/${KEY}.txt`,
  urlList: [SITE, `${SITE}/privacy`, `${SITE}/terms`, `${SITE}/disclaimer`],
});
for (const endpoint of ['https://api.indexnow.org/indexnow', 'https://www.bing.com/indexnow']) {
  const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body });
  console.log('IndexNow (' + new URL(endpoint).host + '):', r.status, r.status === 200 || r.status === 202 ? 'accepted' : await r.text().catch(() => ''));
}
