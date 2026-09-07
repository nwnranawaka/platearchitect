// ─────────────────────────────────────────────────────────────
// GEN-CINEMA — 10 cinematic God-Mode images (black / gold #f5c84c / cyan #00e5ff)
// Provider rules: w,h multiples of 32 in [512,2880], w*h ≤ 2^22 px.
// → we render at max resolution (up to 2880×1408 / 2048×2048) for 4K-grade assets.
// Run: bun scripts/gen-cinema.mjs ; then python3 scripts/post-cinema.py
// Concurrency 2 (provider limit), 2 retries per image.
// ─────────────────────────────────────────────────────────────
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import path from 'path';

const OUT = '/home/z/my-project/public/cinema';
fs.mkdirSync(OUT, { recursive: true });

const STYLE = 'cinematic photography, moody black background, dramatic rim lighting in gold and cyan, luxury premium aesthetic, shallow depth of field, ultra detailed, sharp focus, 8k quality';

const SHOTS = [
  { name: 'hero',        size: '2880x1408', prompt: `Overhead cinematic shot of a luxury dark nutrition spread: black slate table with a premium salmon poke bowl, glowing fresh vegetables, avocado, sesame seeds, wisps of steam, scattered spices, ${STYLE}` },
  { name: 'board',       size: '2048x1152', prompt: `Futuristic AI nutrition intelligence concept: holographic human body silhouette formed from glowing cyan data particles, floating holographic nutrient molecules and macro charts in gold, dark black void background, ${STYLE}` },
  { name: 'audit',       size: '2048x2048', prompt: `Golden holographic shield floating above a dark marble pedestal, streams of cyan data light scanning through it, tiny particles of golden light, security verification concept, ${STYLE}` },
  { name: 'signals',     size: '2048x1152', prompt: `Cinematic visualization of human vitality signals: dark elegant human silhouette with glowing golden and cyan energy nodes connected by a heartbeat light line, wellness data waves radiating, ${STYLE}` },
  { name: 'coach',       size: '2048x2048', prompt: `Premium 3D render of a glowing golden flame burning on a dark obsidian pedestal, symbol of daily motivation streaks, cyan energy swirl orbiting it, floating golden achievement particles, ${STYLE}` },
  { name: 'gallery-am',  size: '2048x2048', prompt: `Cinematic dark food photography: premium protein breakfast plate with soft scrambled eggs, avocado fan, smoked salmon, black ceramic plate on black slate, gentle steam, ${STYLE}` },
  { name: 'gallery-noon',size: '2048x2048', prompt: `Cinematic dark food photography: vibrant power bowl with grilled chicken, roasted vegetables, fresh greens, glossy dressing drizzle, black plate, ${STYLE}` },
  { name: 'gallery-eve', size: '2048x2048', prompt: `Cinematic dark food photography: seared salmon fillet with herb crust, charred lemon, elegant fine-dining plating on black slate, delicate steam rising, ${STYLE}` },
  { name: 'founding',    size: '2048x1152', prompt: `Luxury black metal membership card floating in dark space, embossed golden crown emblem, subtle cyan holographic edge glow, golden dust particles, ${STYLE}` },
  { name: 'app-life',    size: '2880x1408', prompt: `Cinematic lifestyle photography: smartphone showing a glowing dark nutrition app with gold accents, lying on a dark marble kitchen counter beside a beautiful healthy meal bowl, soft morning window light, ${STYLE}` },
];

async function genOne(zai, shot, attempt = 1) {
  try {
    const res = await zai.images.generations.create({ prompt: shot.prompt, size: shot.size });
    const b64 = res?.data?.[0]?.base64;
    if (!b64) throw new Error('empty base64');
    const buf = Buffer.from(b64, 'base64');
    const p = path.join(OUT, `${shot.name}.png`);
    fs.writeFileSync(p, buf);
    console.log(`OK ${shot.name} ${shot.size} (${Math.round(buf.length / 1024)} KB)`);
    return true;
  } catch (e) {
    console.error(`FAIL ${shot.name} attempt ${attempt}: ${e.message?.slice(0, 200)}`);
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 2500));
      return genOne(zai, shot, attempt + 1);
    }
    return false;
  }
}

const zai = await ZAI.create();
// skip shots already rendered (resume-safe)
const queue = SHOTS.filter((s) => !fs.existsSync(path.join(OUT, `${s.name}.png`)));
console.log(`pending: ${queue.map((s) => s.name).join(', ') || 'none'}`);
const workers = Array.from({ length: 2 }, async () => {
  while (queue.length) {
    const shot = queue.shift();
    if (!shot) break;
    await genOne(zai, shot);
  }
});
await Promise.all(workers);
const made = fs.readdirSync(OUT).filter((f) => f.endsWith('.png'));
console.log(`DONE ${made.length}/${SHOTS.length}`);
