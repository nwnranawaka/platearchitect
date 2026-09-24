// Probe: how many concurrent day-calls before 429s?
import ZAI from 'z-ai-web-dev-sdk';

const SHORT = 'Return ONLY minified JSON: {"ok":true,"day":N} where N is the number in this prompt. Day number: ';

async function callDay(zai: any, n: number): Promise<string> {
  try {
    const c = await zai.chat.completions.create({
      messages: [{ role: 'user', content: `${SHORT}${n}` }],
      thinking: { type: 'disabled' }, max_tokens: 50, temperature: 0,
    });
    return `day${n}:OK`;
  } catch (e: any) {
    return `day${n}:${String(e?.message ?? e).slice(0, 60)}`;
  }
}

async function batch(zai: any, ns: number[], label: string) {
  const t0 = Date.now();
  const r = await Promise.all(ns.map((n) => callDay(zai, n)));
  console.log(`[${label}] ${((Date.now() - t0) / 1000).toFixed(1)}s →`, r.join('  '));
}

async function main() {
  const zai = await ZAI.create();
  await batch(zai, [1, 2], 'pool-2');
  await new Promise((r) => setTimeout(r, 4000));
  await batch(zai, [3, 4, 5], 'pool-3');
  await new Promise((r) => setTimeout(r, 4000));
  await batch(zai, [6, 7, 8, 9], 'pool-4');
}
main().catch((e) => { console.error('FAILED:', e?.message ?? e); process.exit(1); });
