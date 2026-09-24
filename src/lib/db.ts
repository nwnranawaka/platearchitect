// ─────────────────────────────────────────────────────────────
// DATA LAYER — Prisma over the Cloudflare D1 binding.
//
// Cloudflare Workers cannot load Prisma's native query engine, so
// the client runs through the official driver adapter
// (@prisma/adapter-d1) bound to the Worker's D1 database. The D1
// binding is resolved lazily on first query inside request scope
// (getCloudflareContext throws outside a request), and the client
// is cached on globalThis per isolate — same pattern as the
// classic dev singleton.
//
// `db` stays a drop-in PrismaClient for every call site; the Proxy
// forwards property access to the real client created on demand.
// ─────────────────────────────────────────────────────────────
import { PrismaClient } from '@prisma/client';
import { PrismaD1 } from '@prisma/adapter-d1';
import type { D1Database } from '@cloudflare/workers-types';
import { getCloudflareContext } from '@opennextjs/cloudflare';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createClient(): PrismaClient {
  const { env } = getCloudflareContext();
  const d1 = (env as Record<string, unknown>).DB as D1Database | undefined;
  if (!d1) {
    throw new Error(
      'D1 binding "DB" not found — add d1_databases to wrangler.jsonc and redeploy.',
    );
  }
  return new PrismaClient({ adapter: new PrismaD1(d1) });
}

function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) globalForPrisma.prisma = createClient();
  return globalForPrisma.prisma;
}

export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getDb();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(client) : value;
  },
});
