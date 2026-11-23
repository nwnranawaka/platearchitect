// /sitemap-index.xml — partitioned master sitemap index (directive §1.7).
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

const SILOS = [
  'painpoints', 'foods_core', 'comparisons', 'conditions', 'lifestyles',
  'country_lk', 'country_gb', 'country_us', 'country_au', 'country_ca', 'country_ae',
];

export async function GET() {
  const now = new Date().toISOString().slice(0, 10);
  const entries = SILOS.map((s) => `  <sitemap><loc>${SITE_URL}/sitemaps/${s}.xml</loc><lastmod>${now}</lastmod></sitemap>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</sitemapindex>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' } });
}
