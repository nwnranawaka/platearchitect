// ─────────────────────────────────────────────────────────────
// COACH ENGINE — "guide them, motivate them" layer.
// Deterministic (zero-latency, always available) daily coaching:
// brief, streak math, today's focus moves, signal-aware micro-tips.
// Lives between the plan (what to eat) and the human (why + how).
// ─────────────────────────────────────────────────────────────
import type { NutritionStrategy, WeatherSnapshot } from './types';

// ── Streak math ──
export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shiftDay(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Consecutive-day streak ending today (or yesterday — grace keeps it alive). */
export function computeStreak(dates: string[]): { current: number; longest: number } {
  if (dates.length === 0) return { current: 0, longest: 0 };
  const set = new Set(dates);
  const sorted = [...set].sort();
  // longest ever
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (shiftDay(sorted[i - 1], 1) === sorted[i]) { run += 1; longest = Math.max(longest, run); }
    else run = 1;
  }
  // current — anchored to today or yesterday (checked-in yesterday → streak alive)
  const today = todayLocal();
  let anchor = set.has(today) ? today : set.has(shiftDay(today, -1)) ? shiftDay(today, -1) : null;
  let current = 0;
  while (anchor && set.has(anchor)) {
    current += 1;
    anchor = shiftDay(anchor, -1);
  }
  return { current, longest: Math.max(longest, current) };
}

// ── Coach voice — rotation pools (deterministic by date, no hydration risk) ──
const OPENERS = [
  'Small hinges swing big doors.',
  'You don\'t need a perfect day — you need a decided one.',
  'Discipline is remembering what you asked for.',
  'The plan is proven. Today is just delivery.',
  'Every meal is a vote for the body you\'re building.',
  'Consistency is the only cheat code.',
  'You architect the plan once. It works for you all week.',
  'Motivation fades. Architecture doesn\'t.',
  'Show up easier than you excuse yourself out.',
  'Your future self already thanked you for today.',
];

const CLOSERS = [
  'One glass of water before every meal — the cheapest upgrade there is.',
  'Eat the protein first. It blunts the whole day\'s cravings.',
  'Walk ten minutes after your biggest meal. Watch what it does to your energy.',
  'Stop eating before you\'re stuffed — satisfied is the target.',
  'Sleep is a macro. Guard it like one.',
  'Chew slowly. Fullness needs about twenty minutes to reach you.',
  'Prep tomorrow\'s lunch tonight — future-you eats better on autopilot.',
  'Hit the plan at 80% and you still win the week.',
];

const STREAK_MILESTONES: Record<number, string> = {
  1: 'Day one logged. Most people never start — you did.',
  3: '3-day streak. The habit is finding its footing.',
  7: 'One full week. You\'re officially not "trying a diet" anymore — you\'re running a system.',
  14: 'Two weeks. This is past the point where plans usually die. Yours is compounding.',
  21: '21 days. The architect habit is wired in. Keep the chain unbroken.',
  30: '30 days. You are the 1% who finishes what they start.',
  50: '50 days. This isn\'t a streak anymore — it\'s your lifestyle.',
  100: '100 days. Legendary. Your consistency is the plan\'s superpower.',
};

export interface CoachInput {
  firstNameHint?: string | null;
  goal: string;
  targetCalories: number;
  waterTarget: number;
  weather?: WeatherSnapshot | null;
  strategy?: NutritionStrategy | null;
  streak: { current: number; longest: number };
  checkedInToday: boolean;
  dayOfPlan: number; // 1..7
  planLabel?: string;
}

export interface CoachMove { id: string; label: string; detail: string }

export interface CoachBrief {
  greeting: string;
  headline: string;
  subline: string;
  quote: string;
  closer: string;
  milestone: string | null;
  moves: CoachMove[];
  tip: string;
}

function hourGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 22) return 'Good evening';
  return 'Late shift';
}

/** Deterministic pseudo-random index from a string (no Math.random → no hydration mismatch). */
function pickByDate(pool: string[], salt = ''): string {
  const d = todayLocal();
  let h = 0;
  const s = d + salt;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

export function buildCoachBrief(input: CoachInput): CoachBrief {
  const { goal, weather, strategy, streak } = input;

  // ── headline: streak milestone > goal-flavored momentum line ──
  const milestone = STREAK_MILESTONES[streak.current] ?? null;
  const goalLine =
    goal === 'fat_loss' ? 'Stay in your deficit without fighting it — the plan already did the hard math.' :
    goal === 'muscle_gain' ? 'Every protein-anchored meal today is a brick in the build.' :
    'Maintenance is a skill most people never learn. You\'re practicing it daily.';

  const headline = milestone ?? (streak.current > 0
    ? `Day ${streak.current + 1} of your streak — ${goalLine.charAt(0).toLowerCase()}${goalLine.slice(1)}`
    : 'Check in below and light the flame — day one is the only hard one.');

  // ── subline: weather + signal aware ──
  const parts: string[] = [];
  if (weather) {
    if (weather.band === 'hot' || weather.band === 'warm') parts.push(`${weather.temperature}°C out — your cooling meals are the right call today`);
    else if (weather.band === 'cold' || weather.band === 'freezing') parts.push(`${weather.temperature}°C out — the warming dishes will land perfectly`);
    else parts.push(`${weather.temperature}°C and mild — balanced day, balanced plate`);
  }
  if (strategy?.signalsDetected.length) parts.push(`${strategy.signalsDetected.length} vital signal${strategy.signalsDetected.length > 1 ? 's' : ''} actively shaping your plan`);
  const subline = parts.length ? parts.join(' · ') : 'Your targets are computed, audited and ready.';

  // ── tip: signal-aware micro-coaching (priority order) ──
  const signalTips: string[] = [];
  if (strategy) {
    if (strategy.protocols.mood.length) signalTips.push(strategy.protocols.mood[0]);
    if (strategy.protocols.recovery.length) signalTips.push(strategy.protocols.recovery[0]);
    if (strategy.mealTiming.length) signalTips.push(strategy.mealTiming[0]);
    if (strategy.emphasize[0]) signalTips.push(`Today, lean into ${strategy.emphasize[0].nutrient.toLowerCase()} — ${strategy.emphasize[0].foods[0] ?? 'your plan already points the way'}.`);
  }
  const tip = signalTips.length ? signalTips[0] : pickByDate(CLOSERS, 'tip');

  // ── today's 3 moves (the daily loop) ──
  const moves: CoachMove[] = [
    { id: 'protein', label: 'Anchor protein at every meal', detail: `Target: ~${Math.round((input.targetCalories * 0.3) / 4)}g at your main meal — it flattens cravings and protects muscle.` },
    { id: 'water', label: `Drink ${input.waterTarget}L water`, detail: 'Hydration drives energy, digestion and fat metabolism. Tap the droplets as you go.' },
    strategy?.signalsDetected.length
      ? { id: 'signal', label: 'Honor one Vital Signal', detail: signalTips[1] ?? tip }
      : { id: 'movement', label: 'Move for 20 minutes', detail: 'A walk counts. Movement is the multiplier on every calorie you\'ve planned.' },
  ];

  return {
    greeting: `${hourGreeting()}, ${input.firstNameHint?.trim() ? input.firstNameHint.trim().split(' ')[0] : 'architect'}.`,
    headline,
    subline,
    quote: pickByDate(OPENERS, 'q'),
    closer: pickByDate(CLOSERS, 'c'),
    milestone,
    moves,
    tip,
  };
}

// ── Check-in response lines (server returns one, client celebrates) ──
export function checkinResponse(energy: number, mood: string, streak: number): string {
  if (mood === 'low') {
    return energy <= 2
      ? 'Logged. Low days are data, not failure — keep meals simple, hydrate, sleep early. The plan holds the line for you.'
      : 'Logged. Tough day, honest check-in — that\'s exactly how progress actually works. Tomorrow\'s plan adjusts with you.';
  }
  if (energy >= 4) {
    return streak >= 3
      ? `High energy on day ${streak} — the plan is compounding. This is what aligned fuel feels like.`
      : 'High energy logged. Ride it — protein, water, movement. Streak starts now.';
  }
  if (mood === 'great') return 'Great mood logged — that\'s the gut–brain axis doing its job. Keep the chain going.';
  return 'Logged. Steady days build unsteady results\' opposite — consistency. See you tomorrow.';
}

// ── Photo Log coach verdict ──
export function photoVerdict(calories: number, targetCalories: number, slotHint: string): string {
  const share = calories / Math.max(1, targetCalories * 0.35); // vs a main-meal share
  if (share > 1.25) return 'Heavier than a typical main — enjoy it, and let the rest of today run lighter on carbs.';
  if (share < 0.55) return 'Lighter than a main meal — if hunger hits in two hours, add protein, not sugar.';
  return 'Right in the pocket for a main meal. This is what on-plan actually looks like.';
}
