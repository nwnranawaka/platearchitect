// ─────────────────────────────────────────────────────────────
// SERVER-LIB TEST HELPER — loads the REAL payment/campaign lib
// modules (stripe-webhook, scarcity, pricing, stripe, email)
// under node:test with the D1 boundary stubbed via a mutable
// globalThis.__DBX proxy. Same contract as harness.mjs: real
// function bodies, stubbed infrastructure, zero network.
// ─────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, '.tmp-tests');

const FILES = ['types.ts', 'pricing.ts', 'stripe.ts', 'scarcity.ts', 'email.ts', 'stripe-webhook.ts'];

export function makeStubDb(overrides = {}) {
  const store = {
    profile: { findUnique: async () => null, update: async () => {}, updateMany: async () => ({ count: 0 }) },
    payment: { findUnique: async () => null, findFirst: async () => null, update: async () => {}, updateMany: async () => ({ count: 0 }), count: async () => 0, upsert: async () => {} },
    scarcityState: { findUnique: async () => null, create: async () => {}, update: async () => {} },
    campaignEvent: { findFirst: async () => null, create: async () => {} },
    emailLog: { create: async () => {}, findFirst: async () => null },
    ...overrides,
  };
  (globalThis).__DBX = store;
  return store;
}

// db.ts stub — every model resolves through the mutable global so tests
// can swap behavior per case.
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'db.ts'),
  `// stub — real db.ts stays untouched\n` +
  `export const db = new Proxy({}, { get: (_t, model) => {\n` +
  `  const g = (globalThis as { __DBX?: Record<string, unknown> }).__DBX;\n` +
  `  if (!g || !(model in g)) throw new Error('stub db: no model ' + String(model));\n` +
  `  return g[model as string];\n` +
  `} });\n`);

/** Transform + cache the real server-lib files; returns import URLs. */
export async function buildServerLib() {
  const ext = (s) => s
    .replace(/from '\.\/([a-z-]+)'/g, "from './$1.ts'")
    .replace(/from '\@\/lib\/([a-z-]+)'/g, "from './$1.ts'");
  for (const f of FILES) {
    let src = ext(fs.readFileSync(path.join(REPO_ROOT, 'src', 'lib', f), 'utf8'));
    if (f === 'stripe.ts') {
      // type-only import must be marked for node's type-stripping loader
      src = src.replace(
        "import { MONTHLY, LIFETIME, RUNNER, ANNUAL, CheckoutPlan, amountCentsFor, formatUsd, type Region } from './pricing.ts';",
        "import { MONTHLY, LIFETIME, RUNNER, ANNUAL, type CheckoutPlan, amountCentsFor, formatUsd, type Region } from './pricing.ts';",
      );
    }
    if (f === 'scarcity.ts') {
      src = src.replace("import { ScarcityInfo } from './types.ts';", "import type { ScarcityInfo } from './types.ts';");
    }
    fs.writeFileSync(path.join(OUT_DIR, f), src);
  }
  const mod = (f) => import(pathToFileURL(path.join(OUT_DIR, f)).href);
  return {
    types: await mod('types.ts'),
    pricing: await mod('pricing.ts'),
    stripe: await mod('stripe.ts'),
    scarcity: await mod('scarcity.ts'),
    email: await mod('email.ts'),
    stripeWebhook: await mod('stripe-webhook.ts'),
  };
}

/** HMAC-sign a payload exactly like Stripe does (v1 scheme). */
export async function stripeSign(payload, secret, timestamp = Math.floor(Date.now() / 1000)) {
  const { createHmac } = await import('node:crypto');
  const sig = createHmac('sha256', secret).update(`${timestamp}.${payload}`, 'utf8').digest('hex');
  return `t=${timestamp},v1=${sig}`;
}
