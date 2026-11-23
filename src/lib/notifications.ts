// ── NOTIFICATION ENGINE — daily tasks · achievements · marketing ──
// Lazy materialization: today's task notifications + achievement checks are
// generated the first time the user's client fetches /api/notifications each
// day (no cron dependency on Workers free tier). Idempotent: deterministic
// ids '<profileId>:<date>:<slug>' make repeat calls no-ops.
import crypto from 'crypto';
import { db } from '@/lib/db';

export interface NotificationRow {
  id: string; profileId: string; kind: string; title: string;
  body: string; icon: string; readAt: string | null; createdAt: string;
}

const todayKey = () => new Date().toISOString().slice(0, 10);
const taskId = (profileId: string, date: string, slug: string) =>
  `${profileId}:${date}:${slug}`;

async function putTask(profileId: string, date: string, slug: string, title: string, body: string, icon: string) {
  const id = taskId(profileId, date, slug);
  await db.$executeRawUnsafe(
    "INSERT OR IGNORE INTO Notification (id, profileId, kind, title, body, icon, createdAt) VALUES (?, ?, 'task', ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))",
    id, profileId, title, body, icon,
  );
}
async function putAchievement(profileId: string, slug: string, title: string, body: string, icon: string) {
  const id = `${profileId}:ach:${slug}`;
  const exists = (await db.$queryRawUnsafe(
    'SELECT id FROM Notification WHERE id = ? LIMIT 1', id,
  )) as unknown as { id: string }[];
  if (exists.length) return false;
  await db.$executeRawUnsafe(
    "INSERT INTO Notification (id, profileId, kind, title, body, icon, createdAt) VALUES (?, ?, 'achievement', ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))",
    id, profileId, title, body, icon,
  );
  return true;
}

export interface DailyCtx {
  hasPlan: boolean;
  streak: number;
  glasses: number;
  waterGoalGlasses: number;
  steps: number;
  slots: { en: string; si: string }[];
  kcalTarget: number;
  proteinTarget: number;
}

/** Materializes today's task + achievement notifications. Idempotent per day. */
export async function ensureDailyNotifications(profileId: string, ctx: DailyCtx): Promise<void> {
  const date = todayKey();

  if (ctx.hasPlan) {
    // daily tasks — one per plan slot + hydration
    for (const s of ctx.slots.slice(0, 4)) {
      await putTask(profileId, date, `slot-${s.en.toLowerCase().replace(/\s+/g, '-')}`,
        `${s.en} is on today's plan`, 'Open My Meals and log it as eaten.', '🍽️');
    }
    await putTask(profileId, date, 'hydration',
      `Hit your ${ctx.waterGoalGlasses}-glass hydration goal`,
      'Every glass counts toward today\'s target — tap + as you drink.', '💧');
    if (ctx.steps >= 8000) {
      await putTask(profileId, date, 'steps', 'NEAT target smashed', '8,000+ steps logged today — this is the fat loss that costs nothing.', '👣');
    }
  }

  // achievements — fire once per milestone, ever
  const milestones: [number, string, string][] = [
    [3, 'Streak 3 — the habit is forming', 'Three consecutive check-ins. Most people never get here.'],
    [7, 'Streak 7 — one full week', 'A week of showing up. This is where diets usually die — yours didn\'t.'],
    [14, 'Streak 14 — two weeks strong', 'Fourteen days of consistency. Your plan has re-architected around your progress.'],
    [30, 'Streak 30 — one full month', 'Thirty days. This is no longer a diet — it\'s how you eat.'],
  ];
  for (const [days, title, body] of milestones) {
    if (ctx.streak >= days) await putAchievement(profileId, `streak-${days}`, title, body, '🔥');
  }
  if (ctx.waterGoalGlasses > 0 && ctx.glasses >= ctx.waterGoalGlasses) {
    await putAchievement(profileId, `water-${date}`, 'Hydration goal — day complete', `All ${ctx.waterGoalGlasses} glasses logged. Your kidneys thank you.`, '💧');
  }
  if (ctx.steps >= 8000) {
    await putAchievement(profileId, `steps-${date}`, 'NEAT 8K — daily movement win', '8,000+ steps logged — the fat-burn that never needed a gym.', '👣');
  }
}

export async function listNotifications(profileId: string, limit = 30): Promise<{ rows: NotificationRow[]; unread: number }> {
  const rows = (await db.$queryRawUnsafe(
    'SELECT id, profileId, kind, title, body, icon, readAt, createdAt FROM Notification WHERE profileId = ? ORDER BY createdAt DESC LIMIT ?',
    profileId, limit,
  )) as unknown as NotificationRow[];
  const unreadRow = (await db.$queryRawUnsafe(
    "SELECT COUNT(*) AS n FROM Notification WHERE profileId = ? AND readAt IS NULL", profileId,
  )) as unknown as { n: number }[];
  return { rows, unread: unreadRow[0]?.n ?? 0 };
}

export async function markAllRead(profileId: string): Promise<void> {
  await db.$executeRawUnsafe(
    "UPDATE Notification SET readAt = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE profileId = ? AND readAt IS NULL",
    profileId,
  );
}

export function newMarketingId(): string {
  return crypto.randomUUID();
}
