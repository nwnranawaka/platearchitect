// V3.1 — plan version history: snapshot before mutation, bounded undo.
import { db } from '@/lib/db';

const KEEP = 10;

/** Snapshot the CURRENT plan before it is overwritten (swap / Smart Plate
 *  replace). Bounded to the last KEEP revisions per profile. */
export async function snapshotPlanRevision(profileId: string, currentPlanJson: string, reason: string): Promise<void> {
  await db.planRevision.create({ data: { profileId, planJson: currentPlanJson, reason: reason.slice(0, 40) } });
  // trim history (deterministic bound)
  const rows = await db.planRevision.findMany({
    where: { profileId },
    orderBy: { createdAt: 'desc' },
    skip: KEEP,
    select: { id: true },
  });
  if (rows.length) await db.planRevision.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } });
}

/** Restore the most recent revision (undo) and remove it from the stack.
 *  Returns the restored plan JSON, or null when there is nothing to undo. */
export async function popPlanRevision(profileId: string): Promise<string | null> {
  const latest = await db.planRevision.findFirst({
    where: { profileId },
    orderBy: { createdAt: 'desc' },
  });
  if (!latest) return null;
  await db.planRevision.delete({ where: { id: latest.id } });
  return latest.planJson;
}
