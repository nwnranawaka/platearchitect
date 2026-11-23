// /sitemaps/{silo}.xml — per-silo URL sitemaps (≤50k URLs each, Google-compliant).
// Silo → URL builder mirrors the drip queue URL shapes exactly.
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic'; // DB-backed; cached at the edge by Cache-Control

const COUNTRIES = ['lk', 'gb', 'us', 'au', 'ca', 'ae'];
const CONDITIONS = [
  'type-2-diabetes', 'pcos-insulin-resistance', 'high-cholesterol', 'hypertension',
  'hypothyroidism', 'fatty-liver', 'iron-deficiency-anemia', 'gerd-acid-reflux',
  'gout-uric-acid', 'postpartum-recovery', 'visceral-obesity', 'prediabetes',
];

interface Row { url: string; lastmod: string }

export async function GET(_req: Request, { params }: { params: Promise<{ silo: string }> }) {
  const silo = (await params).silo.replace(/.xml$/, '');
  const { db } = await import('@/lib/db');
  const now = new Date().toISOString().slice(0, 10);
  let rows: Row[] = [];

  try {
    if (silo === 'painpoints') {
      rows = ((await db.$queryRawUnsafe(
        "SELECT slug, updated_at AS lastmod FROM pseo_pages WHERE is_active = 1",
      )) as unknown as { slug: string; lastmod: string }[]).map((r) => ({
        url: `/guides/${r.slug}`, lastmod: String(r.lastmod ?? now).slice(0, 10),
      }));
    } else if (silo === 'foods_core') {
      const foods = (await db.$queryRawUnsafe('SELECT slug FROM pseo_master_foods')) as unknown as { slug: string }[];
      const attrs = ['calories-and-macros', 'glycemic-index', 'protein-content', 'diabetes-safety'];
      rows = foods.flatMap((f) => [
        { url: `/foods/${f.slug}`, lastmod: now },
        ...attrs.map((a) => ({ url: `/foods/${f.slug}/${a}`, lastmod: now })),
      ]);
    } else if (silo === 'comparisons') {
      const foods = (await db.$queryRawUnsafe('SELECT slug FROM pseo_master_foods ORDER BY id')) as unknown as { slug: string }[];
      // deterministic pairwise set (adjacent-window pairing keeps the file bounded)
      const slugs = foods.map((f) => f.slug);
      rows = [];
      for (let i = 0; i < slugs.length; i++) {
        for (let j = i + 1; j < Math.min(i + 6, slugs.length); j++) {
          rows.push({ url: `/compare/${slugs[i]}-vs-${slugs[j]}`, lastmod: now });
        }
      }
    } else if (silo === 'conditions') {
      const dishes = (await db.$queryRawUnsafe('SELECT slug FROM pseo_master_foods ORDER BY calories LIMIT 205')) as unknown as { slug: string }[];
      rows = CONDITIONS.flatMap((c) =>
        dishes.slice(0, 10).map((f) => ({ url: `/diets/${c}/${f.slug}`, lastmod: now })),
      );
    } else if (silo === 'lifestyles') {
      const profs = (await db.$queryRawUnsafe('SELECT slug FROM pseo_master_professions')) as unknown as { slug: string }[];
      const cities = (await db.$queryRawUnsafe('SELECT slug FROM pseo_master_cities')) as unknown as { slug: string }[];
      rows = profs.flatMap((p) => cities.slice(0, 20).map((c) => ({ url: `/plans/${p.slug}/${c.slug}`, lastmod: now })));
    } else if (silo.startsWith('country_')) {
      const cc = silo.replace('country_', '').toLowerCase();
      if (!COUNTRIES.includes(cc)) return xmlResponse([], now);
      const foods = (await db.$queryRawUnsafe('SELECT slug FROM pseo_master_foods ORDER BY calories LIMIT 30')) as unknown as { slug: string }[];
      rows = foods.map((f) => ({ url: `/${cc}/foods/${f.slug}`, lastmod: now }));
    } else {
      return new Response('Not found', { status: 404 });
    }
  } catch {
    return new Response('Sitemap temporarily unavailable', { status: 503 });
  }

  const body = rows.map((r) => `  <url><loc>${SITE_URL}${r.url}</loc><lastmod>${r.lastmod}</lastmod><changefreq>weekly</changefreq></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`,
    { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=86400' } },
  );
}

function xmlResponse(rows: Row[], now: string) {
  const body = rows.map((r) => `  <url><loc>${SITE_URL}${r.url}</loc><lastmod>${now}</lastmod></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
