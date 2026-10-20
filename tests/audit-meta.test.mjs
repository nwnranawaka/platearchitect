// V3 Phase 2 regression: gate-count single source of truth.
// 1) AUDIT_GATE_COUNT must equal the real engine's AUDIT_CHECK_NAMES length.
// 2) No user-facing copy may carry a stale hardcoded gate count.
// 3) The store rehydration filter (P0-1 fix) must stay in place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { AUDIT_GATE_COUNT } = await import(pathToFileURL(path.join(ROOT, 'src/lib/audit-meta.ts')).href);

const engine = fs.readFileSync(path.join(ROOT, 'src/lib/audit-engine.ts'), 'utf8');
const m = engine.match(/export const AUDIT_CHECK_NAMES\s*=\s*\[([\s\S]*?)\]/);
assert.ok(m, 'AUDIT_CHECK_NAMES not found');
const names = m[1].split('\n').map((l) => l.trim()).filter((l) => l.startsWith("'"))
  .map((l) => l.match(/^'([^']+)'/)[1]);

test(`audit-meta: AUDIT_GATE_COUNT (${AUDIT_GATE_COUNT}) matches engine checks (${names.length})`, () => {
  assert.equal(AUDIT_GATE_COUNT, names.length);
});

// Copy surfaces that must never drift again (Sinhala claim shapes + EN shapes).
const COPY_FILES = [
  'src/app/lk/page.tsx',
  'src/app/jog/page.tsx',
  'src/lib/pricing.ts',
  'src/app/layout.tsx',
  'src/components/ai-diet/StripePaywall.tsx',
  'src/components/ai-diet/Landing.tsx',
  'src/components/ai-diet/GeneratingScreen.tsx',
];

test('audit-meta: no stale gate-count claims in copy surfaces', () => {
  for (const f of COPY_FILES) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const stale = [
      /පරීක්ෂණ 27ක/g, /27-point/g, /27-gate/g, /27 automated checks/g,
      /27 checks/g, /27 safety gates/g,
    ];
    for (const re of stale) assert.equal((s.match(re) || []).length, 0, `${f} carries ${re}`);
  }
});

test('store: rehydration merge filters persisted view (P0-1 fix present)', () => {
  const s = fs.readFileSync(path.join(ROOT, 'src/lib/store.ts'), 'utf8');
  assert.ok(s.includes('merge: (persisted, current)'), 'persist merge filter missing');
  assert.ok(!/view:\s*p\.view/.test(s), 'merge must not restore view');
});
