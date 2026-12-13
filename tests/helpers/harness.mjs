// ─────────────────────────────────────────────────────────────
// TEST HARNESS — loads the REAL src/lib generator code under
// node:test with the infrastructure boundary stubbed (Prisma
// client + D1). Method identical to the forensic audit's runtime
// harness: function bodies are byte-identical; only `db` is a
// stub fed from the committed read-only recipe snapshot.
// Zero network. Zero production contact. Zero new dependencies.
// ─────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, '.tmp-tests');
const SNAPSHOT = path.join(REPO_ROOT, 'backups', 'local-d1-recipes-snapshot-2026-09-24.json');

const TYPE_IMPORT_REWRITES = [
  ["import { MacroPref, MacroTargets, OnboardingAnswers, WorkoutFreq } from './types.ts';", "import type { MacroPref, MacroTargets, OnboardingAnswers, WorkoutFreq } from './types.ts';"],
  [`import {
  BodyHeat, ConditionSign, CravingPattern, DeepScanAnswers, DigestSign,
  EnergyPattern, ExposureSign, MacroTargets, MoodSign, NutritionStrategy,
  OnboardingAnswers, RecoveryStatus, SignalPriority, WeatherSnapshot,
} from './types.ts';`, `import type {
  BodyHeat, ConditionSign, CravingPattern, DeepScanAnswers, DigestSign,
  EnergyPattern, ExposureSign, MacroTargets, MoodSign, NutritionStrategy,
  OnboardingAnswers, RecoveryStatus, SignalPriority, WeatherSnapshot,
} from './types.ts';`],
  [`import {
  AuditIssue, AuditReport, DayPlan, MacroTargets, Meal, NutritionStrategy, OnboardingAnswers, WeatherSnapshot,
} from './types.ts';`, `import type {
  AuditIssue, AuditReport, DayPlan, MacroTargets, Meal, NutritionStrategy, OnboardingAnswers, WeatherSnapshot,
} from './types.ts';`],
  ["import { Diet, MacroTargets, Meal, MealType, NutritionStrategy, OnboardingAnswers, PlanResult, WeatherSnapshot } from './types.ts';", "import type { Diet, MacroTargets, Meal, MealType, NutritionStrategy, OnboardingAnswers, PlanResult, WeatherSnapshot } from './types.ts';"],
];

const FILES = ['types.ts', 'countries.ts', 'vital-signals.ts', 'nasm.ts', 'ai-client.ts', 'meal-roles.ts', 'culture.ts', 'audit-engine.ts', 'safe-ship.ts', 'plan-builder.ts', 'pricing.ts', 'entitlement.ts', 'safety.ts'];

/** Transform + cache the real lib files; returns import URLs. */
export async function buildLib() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const ext = (s) => s
    .replace(/from '\.\/([a-z-]+)'/g, "from './$1.ts'")
    .replace(/from '\@\/lib\/([a-z-]+)'/g, "from './$1.ts'");
  for (const f of FILES) {
    let src = ext(fs.readFileSync(path.join(REPO_ROOT, 'src', 'lib', f), 'utf8'));
    for (const [a, b] of TYPE_IMPORT_REWRITES) src = src.split(a).join(b);
    if (f === 'plan-builder.ts') {
      src = src.replace("import { Recipe } from '@prisma/client';",
        'type Recipe = { id: string; name: string; localName: string | null; country: string; cuisine: string; mealType: string; diet: string; calories: number; protein: number; carbs: number; fat: number; fiber: number; prepMinutes: number; ingredients: string; instructions: string; tags: string; emoji: string; tempFit: string; createdAt: Date };');
      src = src.replace("import { db } from './db.ts';", '');
      src = src.replaceAll('db.recipe.findMany()', '((globalThis as { __DB: { recipe: { findMany: () => Promise<unknown[]> } } }).__DB).recipe.findMany()');
    }
    fs.writeFileSync(path.join(OUT_DIR, f), src);
  }
  const mod = (f) => import(pathToFileURL(path.join(OUT_DIR, f)).href);
  return {
    types: await mod('types.ts'),
    nasm: await mod('nasm.ts'),
    pricing: await mod('pricing.ts'),
    entitlement: await mod('entitlement.ts'),
    safety: await mod('safety.ts'),
    vitalSignals: await mod('vital-signals.ts'),
    culture: await mod('culture.ts'),
    mealRoles: await mod('meal-roles.ts'),
    auditEngine: await mod('audit-engine.ts'),
    safeShip: await mod('safe-ship.ts'),
    planBuilder: await mod('plan-builder.ts'),
  };
}

/** Committed read-only snapshot of the 810-recipe pool (SL Catalog V2 +
 *  Western 500, 2026-11). Some legacy rows carry double-encoded JSON text
 *  fields — decode defensively to the exact Prisma shape (JSON strings). */
export function loadRecipeSnapshot() {
  const j = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
  if (j.recipeCount !== 810) throw new Error(`snapshot drift: expected 810 recipes, got ${j.recipeCount}`);
  const decode = (v) => {
    if (typeof v !== 'string') return JSON.stringify(v ?? []);
    let s = v;
    for (let i = 0; i < 3; i++) {
      if (!s.startsWith('[') && !s.startsWith('{')) return s;
      try {
        const p = JSON.parse(s);
        if (typeof p === 'string') { s = p; continue; }
        return JSON.stringify(p);
      } catch {
        // legacy rows (rc_t15_seitan_01/02) carry literal \" escapes in D1
        const unescaped = s.replace(/\\"/g, '"');
        if (unescaped !== s) { s = unescaped; continue; }
        return s;
      }
    }
    return s;
  };
  return j.recipes.map((r) => ({ ...r, tags: decode(r.tags), ingredients: decode(r.ingredients), instructions: decode(r.instructions) }));
}

/** Install the stub D1 boundary with the snapshot rows. */
export function installDbStub(recipes) {
  (globalThis).__DB = { recipe: { findMany: async () => recipes } };
}

export const PERSONAS = {
  slFatLossOmnivore: {
    goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
    age: 42, gender: 'female', weightKg: 78, heightCm: 158, workoutFreq: '1_2', workoutType: 'mixed',
    sleepHours: 6, stressLevel: 'high', cyclePhase: null, macroPref: 'balanced', cookingTime: 40,
    deepScan: undefined, likedRecipes: [], cuisinePref: 'local',
  },
  slMaintenanceOmnivore: {
    goal: 'maintenance', country: 'Sri Lanka', city: 'Kandy', diet: 'omnivore', allergies: [],
    age: 35, gender: 'male', weightKg: 72, heightCm: 172, workoutFreq: '3_4', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
    deepScan: undefined, likedRecipes: [], cuisinePref: 'local',
  },
  slFatLossVegetarian: {
    goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'vegetarian', allergies: [],
    age: 28, gender: 'female', weightKg: 60, heightCm: 163, workoutFreq: '1_2', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 45,
    deepScan: undefined, likedRecipes: [], cuisinePref: 'local',
  },
  slVegan: {
    goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'vegan', allergies: [],
    age: 30, gender: 'female', weightKg: 65, heightCm: 160, workoutFreq: '1_2', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 40,
    deepScan: undefined, likedRecipes: [], cuisinePref: 'local',
  },
  slMixed: {
    goal: 'maintenance', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
    age: 35, gender: 'male', weightKg: 75, heightCm: 175, workoutFreq: '3_4', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 45,
    deepScan: undefined, likedRecipes: [], cuisinePref: 'mixed',
  },
  slWestern: {
    goal: 'maintenance', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
    age: 35, gender: 'male', weightKg: 75, heightCm: 175, workoutFreq: '3_4', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 45,
    deepScan: undefined, likedRecipes: [], cuisinePref: 'western',
  },
  usOmnivore: {
    goal: 'maintenance', country: 'United States', city: 'New York', diet: 'omnivore', allergies: [],
    age: 35, gender: 'male', weightKg: 80, heightCm: 178, workoutFreq: '3_4', workoutType: 'mixed',
    sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 45,
    deepScan: undefined, likedRecipes: [], cuisinePref: 'local',
  },
};

/** Boot the lib once per process and return a plan-generation helper. */
export async function boot() {
  const recipes = loadRecipeSnapshot();
  installDbStub(recipes);
  const lib = await buildLib();
  const { EMPTY_DEEP_SCAN } = lib.types;
  const generatePlan = async (answers, rotationSalt = 0) => {
    const deepScan = answers.deepScan ?? EMPTY_DEEP_SCAN;
    const withScan = { ...answers, deepScan };
    const targets = lib.nasm.computeTargets(withScan);
    const weather = null;
    const strategy = lib.vitalSignals.buildNutritionStrategy(deepScan, withScan, weather);
    const plan = await lib.planBuilder.buildPlanFromDatabase(withScan, targets, weather, strategy, { rotationSalt });
    return { plan, targets };
  };
  return { lib, recipes, generatePlan };
}
