// Latency probe: one per-day AI call (the new parallel strategy)
import ZAI from 'z-ai-web-dev-sdk';

const PROMPT = `You are a NASM Certified Nutrition Coach. Design ONE day of meals (breakfast, lunch, dinner, snack) for a client in Colombo, Sri Lanka. Current weather: 29°C, humid — prioritize cooling, hydrating foods.
Targets: 2100 kcal, 160g protein, 210g carbs, 70g fat (hit within ±5%).
Local Sri Lankan foods only. Allergies: none.

Return ONLY valid minified JSON, exactly:
{"meals":[{"slot":"breakfast","name":"...","emoji":"🍛","calories":0,"protein":0,"carbs":0,"fat":0,"fiber":0,"prepMinutes":15,"ingredients":[{"item":"...","amount":"100g"}],"instructions":["step"],"tempFit":"cooling","why":"..."}],"totals":{"calories":0,"protein":0,"carbs":0,"fat":0,"fiber":0}}
4 meals. Max 4 instruction steps each. Max 6 ingredients each. No markdown.`;

async function main() {
  const t0 = Date.now();
  const zai = await ZAI.create();
  console.log(`[t+${((Date.now() - t0) / 1000).toFixed(1)}s] ZAI.create() done`);

  const completion = await zai.chat.completions.create({
    messages: [
      { role: 'system', content: 'You output only valid minified JSON. No markdown, no prose.' },
      { role: 'user', content: PROMPT },
    ],
    thinking: { type: 'disabled' },
    temperature: 0.7,
    max_tokens: 3000,
  });
  const dt = ((Date.now() - t0) / 1000).toFixed(1);
  const content = completion.choices[0]?.message?.content ?? '';
  console.log(`[t+${dt}s] day call done, ${content.length} chars`);
  let ok = false;
  try {
    const first = content.indexOf('{');
    const last = content.lastIndexOf('}');
    JSON.parse(content.slice(first, last + 1));
    ok = true;
  } catch { /* not json */ }
  console.log(`valid JSON: ${ok}`);
  console.log('--- head ---');
  console.log(content.slice(0, 200));
  console.log('--- tail ---');
  console.log(content.slice(-400));
}

main().catch((e) => { console.error('FAILED:', e?.message ?? e); process.exit(1); });
