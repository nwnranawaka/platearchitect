// ─────────────────────────────────────────────────────────────
// MEAL ROLE ENGINE (Nutrition V2, Phase 1 — ADR-0001)
// Roles are derived deterministically from existing Recipe data
// (name + tags + mealType) — NO schema change, NO DB writes.
// An explicit override table wins; a per-recipe `roles` tag wins
// over everything (future backfill path → Phase 2 DishRole rows).
//
// Hard slot×role matrix + validator used by:
//   · plan-builder (borrow/candidate gating)
//   · swap API (options + fail-closed apply)
//   · audit engine (check 29 — MEAL_ROLE_VALIDITY)
// ─────────────────────────────────────────────────────────────

export type MealRole =
  | 'STAPLE'
  | 'PROTEIN_MAIN'
  | 'PULSE'
  | 'VEGETABLE_SIDE'
  | 'LEAFY_SIDE'
  | 'CONDIMENT'
  | 'BREAKFAST_MAIN'
  | 'SNACK'
  | 'BEVERAGE'
  | 'COMPOSITE_MEAL'
  | 'UNKNOWN';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/**
 * Hard slot×role matrix (ADR: CULTURAL_ENGINE.md).
 * EMPTY set = role can never be served standalone in that slot.
 * Rationale: condiments/leafy sides/beverages are accompaniments — the
 * gotukola-sambol-as-snack class of bug. Snack slot accepts ONLY SNACK
 * role. Breakfast accepts SNACK-class foods (curd & treacle is a real SL
 * breakfast) but never condiments/sides. Staples alone cannot satisfy
 * lunch/dinner.
 */
export const SLOT_ROLE_MATRIX: Record<MealSlot, MealRole[]> = {
  breakfast: ['BREAKFAST_MAIN', 'STAPLE', 'PROTEIN_MAIN', 'PULSE', 'COMPOSITE_MEAL', 'SNACK'],
  lunch: ['PROTEIN_MAIN', 'PULSE', 'COMPOSITE_MEAL'],
  dinner: ['PROTEIN_MAIN', 'PULSE', 'COMPOSITE_MEAL'],
  snack: ['SNACK'],
};

export interface RoleInput {
  name: string;
  localName?: string | null;
  tags?: string[];
  mealType?: string | null;
  /** explicit recipe id — checked against the override table first */
  id?: string;
}

// ── 1. EXPLICIT OVERRIDES (curated; classifier is verified against the
//      full 153-recipe pool in tests — any misclassification lands here) ──
const ROLE_OVERRIDES: Record<string, MealRole> = {
  // (ids resolved from the audited 153-recipe snapshot; classifier handles
  // all current SL rows — overrides exist for future ambiguous additions)
};

// ── 2. PATTERN TABLES (ordered — first match wins) ─────────────
// Snack FORMats: discrete handheld / tea-time items. Checked before
// composite so "Pol & Seeni Sambol Sandwich" stays a snack.
const SNACK_RE =
  /sandwich|\bbuns?\b|\bbanis\b|kimbula|\brolls?\b|cutlet|cutlets|wadei|wada|i?vadai|kevum|kokis|aggala|halapa|\bpaan\b|short eat|parfait|smoothie|\btrail\b|fruit bowl|refresher|power cup|thambili|king coconut|curd.*treacle|treacle.*curd|meekiri|peanut butter|toasties|toasts\b|\bchips\b|\bcrackers\b|\bpotpourri\b|\bmuffin|\bcookie|\bbiscuit|\bbars?\b/i;
// Accompaniment classes — never standalone.
const CONDIMENT_RE = /^(?!.*(sandwich|bun|roll|plate|with\s|&|\bcurry\b)).*\b(sambol|sambal|lunu miris|moju|maldi fish|maldive fish|chutney|acharu|jaadi|pickl)\b/i;
const LEAFY_SIDE_RE = /\b(mallum|mallung|malluma|(gotu[\s-]?kola|gotukola)[\s-]*(sambol|mallum)$|salad leaves|green leaf)/i;
const VEGETABLE_SIDE_RE = /^(?!.*(plate|with\s|&|\bcurry\b|\brice\b)).*\b(beans|carrot|beetroot|pumpkin|papadam|papadum)$|^(?=.*\bside\b).*\b(vegetable|veggie)\b/i;
const BEVERAGE_RE = /\b(king coconut water| herbal tea|kola kenda tea|smoothie juice|fresh juice|\bjugger\b)\b/i;
// Staple carriers.
const STAPLE_RE = /\b(rice$|^red rice$|string hoppers$|hoppers$|pittu|kiribath|roti$|pol roti$|bread$|\bnaan\b|pita|oats$|porridge$)\b/i;
const BREAKFAST_MAIN_RE = /breakfast|kenda|porridge|congee|kola kenda|mung eta|ghana\b/i;
const PULSE_RE = /\b(dhal|dal\b|parippu|lentil|chickpea|kadala|mung bean|kidney bean|soya)\b/i;
const PROTEIN_MAIN_RE = /\b(chicken|fish|prawn|shrimp|crab|cuttlefish|squad|beef|lamb|egg curry|kurakkan|salmon|tuna|mackerel|sardine|sprats|kottu|steak|souvlaki|skewer|tikka|masala|ceviche|teriyaki|moqueca|tagine|rouladen|paella)\b/i;
// A composed plate/dish: staple+curry ("Red Rice & X Curry Plate"), "A with B", "A & B".
const COMPOSITE_RE = /(\bplate\b|\bwith\b|\band\b|&|\bbowl\b|bento|teishoku|thali|platter|\bset\b|\bcombo\b|\btrey\b|\bbandeja\b|\bstir-?fry\b|\bcurry\b)/i;
// Sweets that are snack-class regardless of composition words.
const SWEET_SNACK_RE = /\b(kokis|kevum|aggala|halapa|kimbula|banis|toffee|caramel|dessert|pudding|watalappan)\b/i;

/** Deterministic role classification for one recipe/meal. */
export function classifyMealRole(input: RoleInput): MealRole {
  const idHit = input.id ? ROLE_OVERRIDES[input.id] : undefined;
  if (idHit) return idHit;
  const tags = input.tags ?? [];
  // future backfill: explicit structured tag wins over patterns
  const roleTag = tags.find((t) => t.startsWith('role:'));
  if (roleTag) return roleTag.slice(5).toUpperCase() as MealRole;

  const name = `${input.name} ${input.localName ?? ''}`.toLowerCase().trim();
  const hasCompositeWord = /\b(with|&)\b|\band\b/i.test(input.name) || COMPOSITE_RE.test(input.name);

  if (SWEET_SNACK_RE.test(name)) return 'SNACK';
  // "X Breakfast Plate" style rows are breakfast mains even though they
  // carry composite words ("plate") — checked before snack patterns.
  if (/\bbreakfast\b/i.test(input.name)) return 'BREAKFAST_MAIN';
  if (SNACK_RE.test(name)) return 'SNACK';
  // leafy-side check before the generic condiment scan — gotukola sambol
  // and mallum-class dishes are leafy sides (more specific classification)
  if (LEAFY_SIDE_RE.test(name)) return 'LEAFY_SIDE';
  if (CONDIMENT_RE.test(name)) return 'CONDIMENT';
  if (VEGETABLE_SIDE_RE.test(name)) return 'VEGETABLE_SIDE';
  if (BEVERAGE_RE.test(name)) return 'BEVERAGE';
  if (hasCompositeWord) {
    // "Rice & Curry Plate" style: composite plates whose FIRST dish is a
    // staple stay composite (they carry their own staple).
    return 'COMPOSITE_MEAL';
  }
  if (BREAKFAST_MAIN_RE.test(name)) return 'BREAKFAST_MAIN';
  if (PULSE_RE.test(name)) return 'PULSE';
  // protein check BEFORE the staple check: a dish like "Shrimp Fried
  // Cauliflower Rice" is a protein main that happens to end in "rice"
  if (PROTEIN_MAIN_RE.test(name)) return 'PROTEIN_MAIN';
  if (STAPLE_RE.test(name)) return 'STAPLE';
  // mealType fallback (DB rows carry it; normalized AI meals = built from recipes)
  if (input.mealType === 'snack') return 'SNACK';
  if (input.mealType === 'breakfast') return 'BREAKFAST_MAIN';
  if (input.mealType === 'lunch' || input.mealType === 'dinner') return 'PROTEIN_MAIN';
  return 'UNKNOWN';
}

/** Human sentence for validator messages. */
export function roleLabel(role: MealRole): string {
  switch (role) {
    case 'CONDIMENT': return 'a condiment (sambol/side-sauce)';
    case 'LEAFY_SIDE': return 'a leafy side (mallum-class)';
    case 'VEGETABLE_SIDE': return 'a vegetable side';
    case 'BEVERAGE': return 'a beverage';
    case 'STAPLE': return 'a plain staple';
    case 'SNACK': return 'a snack-class dish';
    default: return `a ${role.toLowerCase().replace(/_/g, ' ')}`;
  }
}

export interface SlotRoleIssue {
  code: 'ROLE_SLOT_INVALID';
  role: MealRole;
  slot: MealSlot;
  message: string;
}

/**
 * HARD slot/role validator. Returns violations — empty list = shippable.
 * UNKNOWN roles pass (no evidence of violation); every pack-local dish is
 * classifier-covered, verified by tests over the full recipe pool.
 */
export function slotRoleIssues(
  role: MealRole,
  slot: MealSlot,
  dishName = 'This dish',
): SlotRoleIssue[] {
  if (role === 'UNKNOWN') return [];
  const allowed = SLOT_ROLE_MATRIX[slot];
  if (allowed.includes(role)) return [];
  const why =
    role === 'CONDIMENT' ? 'condiments are accompaniments, not standalone meals'
      : role === 'LEAFY_SIDE' ? 'leafy sides are accompaniments, not standalone meals'
        : role === 'VEGETABLE_SIDE' ? 'vegetable sides are accompaniments, not standalone meals'
          : role === 'BEVERAGE' ? 'beverages are not meals'
            : role === 'STAPLE' && slot !== 'breakfast' ? 'a staple alone is not a complete main meal'
              : role === 'SNACK' ? 'snack-class dishes cannot replace a main meal'
                : `not a valid standalone dish for the ${slot} slot`;
  return [{
    code: 'ROLE_SLOT_INVALID',
    role,
    slot,
    message: `"${dishName}" is ${roleLabel(role)} — ${why}.`,
  }];
}
