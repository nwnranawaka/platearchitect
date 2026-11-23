// ── pSEO DATA LAYER — D1 reads for the programmatic matrix ──
// Every query is a single indexed lookup; pages render on demand and are
// cached at the edge (revalidate 7d) so crawler traffic costs 1 read/page.
import { db } from '@/lib/db';

export interface PseoFood {
  slug: string; name: string; category: string;
  calories: number; protein: number; carbs: number; fat: number; fiber: number;
  glycemic_index: number; clinical_tags_json: string; thermal_nature: string;
  heritage_region: string; key_ingredients_json: string; clinical_summary: string;
}
export interface PseoCondition {
  slug: string; name: string; category: string; primary_concern: string;
  recommended_nutrients_json: string; forbidden_nutrients_json: string; clinical_mechanism: string;
}
export interface PseoProfession {
  slug: string; name: string; activity_level: string; primary_health_risk: string; meal_timing_strategy: string;
}
export interface PseoCity {
  slug: string; name: string; country_code: string; country_name: string;
  local_supermarkets_json: string; currency_code: string; currency_symbol: string;
}
export interface PseoAttribute { slug: string; name: string; description: string }
export interface PseoGuide {
  slug: string; hook_number: number; category_name: string; title: string;
  meta_title: string; meta_description: string; primary_keyword: string;
  secondary_keywords_json: string; sinhala_hook: string; english_hook: string;
  pain_trigger: string; target_persona: string; clinical_verdict: string;
  recommended_dish: string; base_calories: number; base_protein: number;
  base_carbs: number; base_fat: number; base_glycemic_index: number;
  portion_slider_data_json: string; faqs_json: string; internal_links_json: string;
  canonical_url: string;
}
export interface DripUrl { url: string; silo: string }

const J = <T,>(s: string | null | undefined, fallback: T): T => {
  try { const v = JSON.parse(s ?? ''); return (v ?? fallback) as T; } catch { return fallback; }
};
export const parseTags = (s: string | null | undefined): string[] => J<string[]>(s, []);
export const parseFaqs = (s: string | null | undefined): { question: string; answer: string }[] => J(s, []);
export const parseLinks = (s: string | null | undefined): { title: string; url: string }[] => J(s, []);
export const parseList = (s: string | null | undefined): string[] => J<string[]>(s, []);
export const parsePortion = (
  s: string | null | undefined,
): { default_portion_grams: number; min_grams: number; max_grams: number; calorie_per_gram: number; protein_per_gram: number } =>
  J(s, { default_portion_grams: 180, min_grams: 80, max_grams: 350, calorie_per_gram: 2.2, protein_per_gram: 0.18 });

export async function getGuide(slug: string): Promise<PseoGuide | null> {
  return (db.$queryRawUnsafe('SELECT * FROM pseo_pages WHERE slug = ? AND is_active = 1 LIMIT 1', slug).then(
    (rows) => (rows as PseoGuide[])[0] ?? null,
  ) as unknown) as Promise<PseoGuide | null>;
}
export async function getFoodBySlug(slug: string): Promise<PseoFood | null> {
  const rows = (await db.$queryRawUnsafe('SELECT * FROM pseo_master_foods WHERE slug = ? LIMIT 1', slug)) as unknown as PseoFood[];
  return rows[0] ?? null;
}
export async function getCondition(slug: string): Promise<PseoCondition | null> {
  const rows = (await db.$queryRawUnsafe('SELECT * FROM pseo_master_conditions WHERE slug = ? LIMIT 1', slug)) as unknown as PseoCondition[];
  return rows[0] ?? null;
}
export async function getProfession(slug: string): Promise<PseoProfession | null> {
  const rows = (await db.$queryRawUnsafe('SELECT * FROM pseo_master_professions WHERE slug = ? LIMIT 1', slug)) as unknown as PseoProfession[];
  return rows[0] ?? null;
}
export async function getCity(slug: string): Promise<PseoCity | null> {
  const rows = (await db.$queryRawUnsafe('SELECT * FROM pseo_master_cities WHERE slug = ? LIMIT 1', slug)) as unknown as PseoCity[];
  return rows[0] ?? null;
}
export async function getAttribute(slug: string): Promise<PseoAttribute | null> {
  const rows = (await db.$queryRawUnsafe('SELECT * FROM pseo_master_attributes WHERE slug = ? LIMIT 1', slug)) as unknown as PseoAttribute[];
  return rows[0] ?? null;
}
export async function allFoods(): Promise<PseoFood[]> {
  return (await db.$queryRawUnsafe('SELECT * FROM pseo_master_foods ORDER BY name')) as unknown as PseoFood[];
}
export async function allConditions(): Promise<PseoCondition[]> {
  return (await db.$queryRawUnsafe('SELECT * FROM pseo_master_conditions ORDER BY name')) as unknown as PseoCondition[];
}
export async function allProfessions(): Promise<PseoProfession[]> {
  return (await db.$queryRawUnsafe('SELECT * FROM pseo_master_professions ORDER BY name')) as unknown as PseoProfession[];
}
export async function allCities(): Promise<PseoCity[]> {
  return (await db.$queryRawUnsafe('SELECT * FROM pseo_master_cities ORDER BY name')) as unknown as PseoCity[];
}
export async function allAttributes(): Promise<PseoAttribute[]> {
  return (await db.$queryRawUnsafe('SELECT * FROM pseo_master_attributes ORDER BY name')) as unknown as PseoAttribute[];
}
export async function allGuideSlugs(): Promise<{ slug: string; updated_at: string }[]> {
  return (await db.$queryRawUnsafe('SELECT slug, updated_at FROM pseo_pages WHERE is_active = 1')) as unknown as { slug: string; updated_at: string }[];
}
export async function dripBatch(limit: number, silo?: string): Promise<DripUrl[]> {
  const rows = silo
    ? (await db.$queryRawUnsafe('SELECT url, silo FROM pseo_drip_queue WHERE status = ? AND silo = ? ORDER BY priority DESC, id LIMIT ?', 'queued', silo, limit)) as unknown as DripUrl[]
    : (await db.$queryRawUnsafe('SELECT url, silo FROM pseo_drip_queue WHERE status = ? ORDER BY priority DESC, id LIMIT ?', 'queued', limit)) as unknown as DripUrl[];
  return rows;
}
export async function markPushed(urls: string[], engine: 'google' | 'bing'): Promise<void> {
  if (!urls.length) return;
  const col = engine === 'google' ? 'pushed_to_google' : 'pushed_to_bing';
  const placeholders = urls.map(() => '?').join(',');
  await db.$queryRawUnsafe(
    `UPDATE pseo_drip_queue SET ${col} = 1, pushed_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
     WHERE url IN (${placeholders}) AND status = 'queued'`,
    ...urls,
  );
}
export async function logDrip(endpoint: string, urlCount: number, httpStatus: number, body: string): Promise<void> {
  await db.$queryRawUnsafe(
    "INSERT INTO pseo_gsc_logs (endpoint, url_count, http_status, response_body, ran_at) VALUES (?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))",
    endpoint, urlCount, httpStatus, body.slice(0, 500),
  );
}
export async function dripStats(): Promise<{ queued: number; google: number; bing: number }> {
  const r = (await db.$queryRawUnsafe(
    "SELECT COUNT(*) AS queued, SUM(pushed_to_google) AS google, SUM(pushed_to_bing) AS bing FROM pseo_drip_queue",
  )) as unknown as { queued: number; google: number | null; bing: number | null }[];
  return { queued: r[0]?.queued ?? 0, google: r[0]?.google ?? 0, bing: r[0]?.bing ?? 0 };
}
