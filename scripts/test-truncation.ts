// Probe: confirm output truncation — capture tails of invalid day outputs
import ZAI from 'z-ai-web-dev-sdk';

const SYSTEM = `You are "AI Diet Architect" — a NASM Certified Nutrition Coach (CNC). You design ONE day of a 7-day meal plan.

RULES: local foods only; weather-synced (29°C humid → cooling); day totals within ±5% of 2100 kcal / 160g protein / 210g carbs / 70g fat; no allergens; compact: max 5 ingredients, max 3 SHORT instruction steps (≤10 words each), one-line why.

OUTPUT — ONLY valid minified JSON:
{"meals":[{"slot":"breakfast","name":"...","emoji":"🍛","calories":0,"protein":0,"carbs":0,"fat":0,"fiber":0,"prepMinutes":0,"ingredients":[{"item":"...","amount":"100g"}],"instructions":["step"],"tempFit":"cooling","why":"..."}],"totals":{"calories":0,"protein":0,"carbs":0,"fat":0,"fiber":0}}
Exactly 4 meals: breakfast, lunch, dinner, snack. No markdown.`;

async function main() {
  const zai = await ZAI.create();
  for (let round = 1; round <= 3; round++) {
    try {
      const c = await zai.chat.completions.create({
        messages: [{ role: 'user', content: `${SYSTEM}\n\nDesign DAY ${round}. JSON only.` }],
        thinking: { type: 'disabled' }, temperature: 0.8, max_tokens: 4000,
      });
      const content = c.choices[0]?.message?.content ?? '';
      let valid = false;
      try { JSON.parse(content); valid = true; } catch { /* inspect */ }
      console.log(`round ${round}: ${content.length} chars, valid=${valid}`);
      if (!valid) {
        console.log('--- tail 220 ---');
        console.log(content.slice(-220));
      }
    } catch (e: any) {
      console.log(`round ${round}: ERROR ${String(e?.message).slice(0, 60)}`);
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
}
main().catch((e) => { console.error('FAILED:', e?.message ?? e); process.exit(1); });
