// ═══════════════════════════════════════════════════════════════
// SMART PLATE — bilingual dish matcher (deterministic NLU).
//
// Maps free text ("අද බත්, පරිප්පු, මාළු කරි, බෝංචි, පොල් සම්බෝල
// තියෙනවා" / "rice, dhal, fish curry") to verified component IDs.
// No LLM in V1: alias containment + token overlap scoring, fully
// deterministic and instant. The LLM assist path (if ever added)
// must still return IDs through validatePickIds — never free text.
// ═══════════════════════════════════════════════════════════════
import { PLATE_FOODS, FOODS_BY_ID } from './foods.ts';

export interface DishMatch {
  foodId: string;
  matchedText: string;
  score: number;
}

export interface ParseResult {
  matches: DishMatch[];
  unknown: string[];
}

const SEPARATORS = /[,،;؛\n]|,\s|\s(?:සහ|සමඟ|ද|සහ ද|and|plus|වගේ)\s/gi;

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u200d\u200b\u200c]/g, '') // zero-width joiners in Sinhala clusters
    .replace(/[^\p{Script=Sinhala}\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreDish(dish: string, alias: string): number {
  const d = normalize(dish);
  const a = normalize(alias);
  if (!d || !a) return 0;
  if (d === a) return 100;
  if (d.includes(a)) return 80 + Math.min(15, a.length / 2);
  if (a.includes(d) && d.length >= 3) return 70 + Math.min(10, d.length / 2);
  // token overlap (order-insensitive)
  const dt = new Set(d.split(' ').filter((t) => t.length > 1));
  const at = a.split(' ').filter((t) => t.length > 1);
  if (!dt.size || !at.length) return 0;
  const hit = at.filter((t) => [...dt].some((x) => x === t || (x.length >= 4 && t.startsWith(x.slice(0, 4))))).length;
  return hit === 0 ? 0 : Math.round((hit / at.length) * 55);
}

export function parseDishes(text: string): ParseResult {
  const raw = (text ?? '')
    .replace(/තියෙනවා|තියෙනවා\.|ඇතුළු|ආදිය|වගේ|වගේ\.|today|have|got|home|අද|ඉදිරිපත්|උයා|උයලා|තියන/gi, ' ')
    .split(SEPARATORS)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const matches: DishMatch[] = [];
  const unknown: string[] = [];
  const taken = new Set<string>();

  for (const dish of raw) {
    let best: DishMatch | null = null;
    for (const f of PLATE_FOODS) {
      if (taken.has(f.id)) continue;
      for (const alias of [f.nameEn, f.nameSi, ...f.aliases]) {
        const sc = scoreDish(dish, alias);
        if (sc >= 45 && (!best || sc > best.score)) {
          best = { foodId: f.id, matchedText: dish, score: sc };
        }
      }
    }
    if (best) { matches.push(best); taken.add(best.foodId); }
    else unknown.push(dish);
  }
  return { matches: matches.sort((a, b) => b.score - a.score), unknown };
}

export function validatePickIds(ids: string[]): string[] {
  return (ids ?? []).filter((id) => typeof id === 'string' && !!FOODS_BY_ID[id]);
}
