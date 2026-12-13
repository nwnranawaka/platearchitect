import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sessionOwnsProfile } from '@/lib/social-auth';
import { clientKey, rateLimit } from '@/lib/rate-limit';
import { buildPlanFromDatabase } from '@/lib/plan-builder';
import { runDeterministicAudit, autoRepairDays, AUDIT_CHECK_NAMES } from '@/lib/audit-engine';
import { buildNutritionStrategy } from '@/lib/vital-signals';
import { targetAdjustNotes } from '@/lib/nasm';
import { hardStopReason, conditionNotes, conditionsOf } from '@/lib/safety';
import { freshUpgradeState, rehydrateAnswersFromProfile } from '@/lib/plan-upgrade';
import { sendEmail, welcomeEmail, alreadySent } from '@/lib/email';
import { findCountry } from '@/lib/countries';
import { BLOCKING_CODES, blockingCodesOf, rotationSaltFor } from '@/lib/safe-ship';
import { type AuditReport, type NutritionStrategy, type PlanResult, type WeatherSnapshot, type OnboardingAnswers } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 120;

/**
 * POST /api/generate-plan — FAST, non-blocking architecture:
 *
 *   1. If a complete plan already exists  → return instantly.
 *   2. Otherwise build the deterministic DB baseline (usually < 2s),
 *      persist it, and return immediately → the client can proceed.
 *   3. Seed the RESUMABLE AI-upgrade state on the plan. The client
 *      polls /api/plan, and every poll advances the upgrade by one
 *      bounded chunk (see lib/plan-upgrade.ts). Workers cancel
 *      floating promises after the response — a state machine driven
 *      by the existing poll loop is the serverless-correct pattern.
 */

/** Deterministic-only audit for the instant DB baseline (no AI, <10ms). */
function auditBaseline(plan: PlanResult, answers: OnboardingAnswers, targets: { calories: number; protein: number; carbs: number; fat: number; water: number }, strategy?: NutritionStrategy | null): AuditReport {
  const repairs = autoRepairDays(plan.days, answers, targets);
  const det = runDeterministicAudit(plan.days, answers, targets, strategy);
  const checksPassed = AUDIT_CHECK_NAMES.length - det.results.filter((r) => !r).length;
  const crit = det.issues.filter((i) => i.severity === 'critical').length;
  const major = det.issues.filter((i) => i.severity === 'major').length;
  const minor = det.issues.length - crit - major;
  return {
    passed: crit === 0 && major === 0,
    score: Math.max(35, Math.min(100, 100 - crit * 12 - major * 6 - minor * 2)),
    checksTotal: AUDIT_CHECK_NAMES.length,
    checksPassed,
    deterministic: { passed: checksPassed, total: AUDIT_CHECK_NAMES.length, issues: det.issues },
    aiAudit: null,
    aiIssues: [],
    repairs,
    auditedAt: new Date().toISOString(),
  };
}

/**
 * SAFE-SHIP GATE semantics live in src/lib/safe-ship.ts (ADR-0005):
 * blocking = safety-critical codes only; the ladder retries deterministically.
 */

export async function POST(req: NextRequest) {
  try {
    const { profileId } = (await req.json()) as { profileId?: string };
    if (!profileId) return NextResponse.json({ error: 'profileId required' }, { status: 400 });
    // AUDIT P0-2 + P1: generation is a 60-120s compute + welcome-email
    // path — ownership-guarded and IP-rate-limited against flooding.
    if (!(await sessionOwnsProfile(req, profileId))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    const genRlMax = Number(process.env.GENERATE_PLAN_RL_MAX ?? 5); // env-gated for the live sweep; production default 5/hour/IP
  if (!rateLimit(clientKey(req, 'generate-plan'), genRlMax, 60 * 60_000)) {
      return NextResponse.json({ error: 'Too many generations this hour' }, { status: 429 });
    }

    const p = await db.profile.findUnique({ where: { id: profileId }, include: { plan: true } });
    if (!p) return NextResponse.json({ error: 'Profile not found' }, { status: 404 });

    const answers = rehydrateAnswersFromProfile(p);
    // Re-apply the safety gate on stored data: pregnancy column +
    // safety intake persisted inside the deepScan JSON by /api/profile.
    try {
      const raw = p.deepScan ? JSON.parse(p.deepScan) as { _safety?: Record<string, unknown> } : null;
      const sf = raw?._safety ?? {};
      answers.tryingToConceive = sf.tryingToConceive === true;
      answers.eatingDisorder = sf.eatingDisorder === true;
      answers.diabetesType = (sf.diabetesType as OnboardingAnswers['diabetesType']) ?? null;
      answers.medication = Array.isArray(sf.medication) ? sf.medication as OnboardingAnswers['medication'] : [];
      answers.appetite = (sf.appetite as OnboardingAnswers['appetite']) ?? null;
      answers.menopauseStatus = (sf.menopauseStatus as OnboardingAnswers['menopauseStatus']) ?? null;
      answers.conditions = conditionsOf(answers);
    } catch { /* corrupt JSON — gate below still sees age/BMI/conditions */ }
    if (p.pregnancy === 'pregnant' || p.pregnancy === 'breastfeeding' || p.pregnancy === 'no') {
      answers.pregnancy = p.pregnancy;
    }
    // ── HARD STOP (P0): referral only — no plan, no paywall, even if
    // a plan was generated before this gate existed. ──
    const hardStop = hardStopReason(answers);
    if (hardStop) return NextResponse.json({ error: 'hard_stop', message: hardStop }, { status: 422 });
    const notes = [...new Set([...conditionNotes(answers.conditions), ...targetAdjustNotes(answers).map((n) => n.note)])];
    // resolve favorite ids → dish names once, for the AI day prompts
    if (answers.likedRecipes?.length) {
      const liked = await db.recipe.findMany({ where: { id: { in: answers.likedRecipes.slice(0, 20) } }, select: { name: true } });
      answers.likedRecipeNames = liked.map((r) => r.name);
    }
    const targets = {
      calories: p.targetCalories, protein: p.proteinTarget,
      carbs: p.carbTarget, fat: p.fatTarget, water: p.waterTarget,
    };
    const weather: WeatherSnapshot | null = p.weather ? JSON.parse(p.weather) : null;

    // 1) Complete plan already stored? return instantly. If it is still a
    //    DB plan with no upgrade in progress, seed a fresh one.
    const existing: PlanResult | null = p.plan ? JSON.parse(p.plan.planJson) : null;
    if (existing && existing.days.length === 7) {
      if (existing.engine !== 'ai' && !existing.upgrade) {
        existing.upgrade = freshUpgradeState();
        await db.mealPlan.update({
          where: { profileId },
          data: { planJson: JSON.stringify(existing) },
        });
      }
      const upgrading = existing.engine !== 'ai' && !!existing.upgrade && existing.upgrade.phase !== 'done';
      return NextResponse.json({ ok: true, engine: existing.engine, upgrading, notes });
    }

    // 2) Fast deterministic baseline (usually < 2s) — the user sees a full
    //    plan even if the AI never finishes. SAFE-SHIP LADDER (ADR-0005):
    //    up to 3 deterministic re-compositions (rotation salt) until an
    //    attempt clears the blocking (safety-critical) audit codes. The
    //    first clean attempt ships; otherwise the best attempt ships with
    //    audit.passed=false and the blocking codes recorded — never silent.
    const strategy = buildNutritionStrategy(answers.deepScan, answers, weather);
    strategy.targetAdjust = notes.map((note) => ({ calories: 0, note }));

    const salts = [0, rotationSaltFor(profileId), (rotationSaltFor(profileId) + 7919) % 104729];
    let baseline: PlanResult | null = null;
    let lastAttempt: { plan: PlanResult; audit: AuditReport; blocked: string[] } | null = null;
    for (const salt of salts) {
      const attempt = await buildPlanFromDatabase(answers, targets, weather, strategy, { rotationSalt: salt });
      const audit = auditBaseline(attempt, answers, targets, strategy);
      const blocked = blockingCodesOf(audit);
      if (!lastAttempt || blocked.length < lastAttempt.blocked.length ||
        (blocked.length === lastAttempt.blocked.length && audit.score > lastAttempt.audit.score)) {
        lastAttempt = { plan: attempt, audit, blocked };
      }
      if (blocked.length === 0) { baseline = attempt; lastAttempt = { plan: attempt, audit, blocked }; break; }
    }
    if (!baseline && lastAttempt) {
      // ladder exhausted — deliver the best attempt, visibly unverified
      baseline = lastAttempt.plan;
      lastAttempt.audit.repairs.push(
        `Safe-ship ladder exhausted (${lastAttempt.blocked.join(', ')}) — delivered UNVERIFIED; see audit findings.`,
      );
    }
    baseline = baseline!;
    baseline.audit = lastAttempt!.audit;
    if (lastAttempt!.blocked.length) baseline.audit.passed = false;
    baseline.upgrade = freshUpgradeState();
    await db.mealPlan.upsert({
      where: { profileId },
      update: { planJson: JSON.stringify(baseline), engine: 'database', auditJson: JSON.stringify(baseline.audit) },
      create: { profileId, planJson: JSON.stringify(baseline), engine: 'database', auditJson: JSON.stringify(baseline.audit) },
    });

    // ── welcome email with their data (deduped, never blocks delivery) ──
    if (p.email && !p.emailOptOut && !(await alreadySent(profileId, 'welcome'))) {
      const c = findCountry(p.country);
      const uniqDishes = new Set(baseline.days.flatMap((d) => d.meals.map((m) => m.name))).size;
      const tpl = welcomeEmail({
        name: p.fullName?.split(' ')[0] ?? 'there', email: p.email, goal: p.goal,
        city: p.city, country: c?.name ?? p.country,
        kcal: targets.calories, protein: targets.protein, carbs: targets.carbs,
        fat: targets.fat, water: Math.round(targets.water * 10) / 10,
        auditPassed: baseline.audit.checksPassed, auditTotal: baseline.audit.checksTotal,
        recipeCount: uniqDishes,
      });
      await sendEmail({ to: p.email, ...tpl, type: 'welcome', profileId }).catch(() => {});
    }

    return NextResponse.json({ ok: true, engine: 'database', upgrading: true, notes });
  } catch (e) {
    console.error('[generate-plan] error', e);
    return NextResponse.json({ error: 'Plan generation failed' }, { status: 500 });
  }
}
