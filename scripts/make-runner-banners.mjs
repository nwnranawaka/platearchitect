// ═══════════════════════════════════════════════════════════════
// RUNNER BANNER GENERATOR — 5 print-ready 6×3 ft flex designs for
// the Kadawatha jogging-track QR campaign (docs/JOGGER_CAMPAIGN_PLAN.md).
//
//   node scripts/make-runner-banners.mjs
//
// Output → marketing/banners/
//   KDW1..KDW5.svg  vector masters (print from these when possible)
//   KDW1..KDW5.png  7200×3600 (100 DPI at 6×3 ft) raster proofs
//   preview.html    all five, scaled, with the print spec
//
// QR → https://platearchitect.com/jog?t=KDWn  (unique code per
// banner = the campaign's measurement layer). QR is 300/1800 of
// the 6 ft width ≈ 30.5 cm → scans reliably at ~3 m (Denso Wave
// 10:1 rule). ECC Q; the white panel provides the quiet zone.
// ═══════════════════════════════════════════════════════════════
import QRCode from 'qrcode';
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'marketing', 'banners');
mkdirSync(OUT, { recursive: true });

const W = 1800, H = 900; // 6×3 ft at 1 unit ≈ 1.016 mm
const GOLD = '#f5c84c', GOLD_DEEP = '#a8842a', CYAN = '#00e5ff';
const DARK = '#0c0d10';
const LIGHT = '#faf7ef';
const SIN = `font-family="Nirmala UI, Noto Sans Sinhala, Iskoola Pota, sans-serif"`;
const EN = `font-family="Arial, sans-serif"`;
const LEFT_MAX = 1020;   // left column text budget (x=80 → 1100; QR panel at 1180)

// ── pixel-exact text fitting ──────────────────────────────────
// Rasterize each string once (weight-correct, same font stack) and
// measure its real advance via trim(); font metrics scale linearly,
// so one measurement at size 100 yields the exact size for any budget.
const measureCache = new Map();
async function measurePerSize(text, weight, familyAttr) {
  const key = `${text}|${weight}|${familyAttr}`;
  if (measureCache.has(key)) return measureCache.get(key);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="6000" height="360"><text x="10" y="240" ${familyAttr} font-weight="${weight}" font-size="100" fill="#ffffff">${text}</text></svg>`;
  const trimmed = await sharp(Buffer.from(svg), { density: 72 }).png().trim({ threshold: 8 }).toBuffer({ resolveWithObject: true });
  const per = Math.max(0.1, trimmed.info.width / 100);
  measureCache.set(key, per);
  return per;
}
/** Largest font-size (≤ size, ≥ 20) whose real rendered width fits maxW. */
async function fitSize(text, size, weight, familyAttr, maxW) {
  const per = await measurePerSize(text, weight, familyAttr);
  const wanted = Math.min(size, Math.floor(maxW / per));
  return Math.max(20, wanted);
}

// ── QR ────────────────────────────────────────────────────────
async function qrGroup(url, x, y, size) {
  const svg = await QRCode.toString(url, {
    type: 'svg', errorCorrectionLevel: 'Q', margin: 0,
    color: { dark: '#0a0a0a', light: '#ffffff' },
  });
  // keep the WHOLE inner content (white bg path + stroked module path)
  const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const n = Number(svg.match(/viewBox="0 0 (\d+) /)[1]);
  return `<g transform="translate(${x},${y}) scale(${size / n})">${inner}</g>`;
}

// minimal phone-with-QR glyph (no icon fonts — prints cleanly)
const phoneIcon = (cx, cy, s, stroke) => `
  <g transform="translate(${cx},${cy}) scale(${s})" fill="none" stroke="${stroke}" stroke-width="9">
    <rect x="-46" y="-86" width="92" height="172" rx="16"/>
    <rect x="-32" y="-66" width="64" height="120" rx="6" fill="${stroke}" stroke="none" opacity="0.14"/>
    <g fill="${stroke}" stroke="none">
      <rect x="-24" y="-56" width="22" height="22"/><rect x="6" y="-56" width="18" height="22"/>
      <rect x="-24" y="-26" width="16" height="16"/><rect x="-2" y="-26" width="28" height="16"/>
      <rect x="-24" y="-4" width="30" height="18"/><rect x="12" y="-4" width="12" height="18"/>
      <rect x="-24" y="20" width="22" height="22"/><rect x="4" y="20" width="20" height="22"/>
    </g>
  </g>`;

// ── shared chrome ─────────────────────────────────────────────
function brand(dark) {
  const t1 = dark ? '#ffffff' : '#17181c';
  const t2 = dark ? '#9aa0a8' : '#6b6f76';
  return `
  <g>
    <rect x="80" y="72" width="66" height="66" rx="14" fill="url(#goldGrad)"/>
    <text x="113" y="119" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="44" fill="#111">A</text>
    <text x="164" y="102" ${SIN} font-weight="700" font-size="42" fill="${t1}">Plate <tspan fill="${GOLD}">Architect</tspan></text>
    <text x="164" y="134" ${SIN} font-size="21" fill="${t2}">Runner&apos;s Plate · දිවීමට ගැලපෙන AI ආහාර වැඩසටහන</text>
  </g>`;
}

const STRIP_TEXT = 'රු 990/මාසය · පළමු දිවිගෙන 500ට · මිල ජීවිත කාලයටම අගුළු';
async function offerStrip(dark) {
  const size = await fitSize(STRIP_TEXT, 38, 800, SIN, 880);
  return `
  <g>
    <rect x="80" y="706" width="1030" height="92" rx="18" fill="url(#goldGrad)"/>
    <text x="595" y="${706 + 46 + size * 0.36}" text-anchor="middle" ${SIN} font-weight="800" font-size="${size}" fill="#151004">${STRIP_TEXT}</text>
    <text x="80" y="848" ${SIN} font-size="20" fill="${dark ? '#8b919a' : '#7a7e86'}">AI ආහාර වැඩසටහන · පරීක්ෂණ 27කින් තහවුරු කළ · NASM/WHO ප්‍රමිතිය · platearchitect.com</text>
  </g>`;
}

async function qrPanel(code) {
  const url = `https://platearchitect.com/jog?t=${code}`;
  const qr = await qrGroup(url, 1290, 200, 300);
  return `
  <g>
    <rect x="1180" y="110" width="540" height="680" rx="26" fill="#ffffff"/>
    ${qr}
    ${phoneIcon(1440, 560, 0.58, '#15161a')}
    <text x="1440" y="690" text-anchor="middle" ${SIN} font-weight="800" font-size="42" fill="#15161a">SCAN කරන්න</text>
    <text x="1440" y="728" text-anchor="middle" ${SIN} font-size="22" fill="#6b6f76">කඩවත දිවීමේ පථය · Kadawatha</text>
    <text x="1440" y="764" text-anchor="middle" font-family="Arial, sans-serif" font-size="21" fill="#9a9ea6">platearchitect.com/jog</text>
  </g>`;
}

// fitted left-column <text> — async: measures real glyph advance
const T = async (y, text, size, opts = {}) => {
  const family = opts.en ? EN : SIN;
  const weight = opts.weight ?? 800;
  const s = await fitSize(text, size, weight, family, opts.maxW ?? LEFT_MAX);
  const fill = opts.fill ?? '#ffffff';
  return `<text x="${opts.x ?? 80}" y="${y}" ${family} font-weight="${weight}" font-size="${s}" fill="${fill}"${opts.extra ?? ''}>${text}</text>`;
};

// ── the five designs ──────────────────────────────────────────
const designs = [
  {
    code: 'KDW1', name: 'the-other-23-hours', dark: true,
    body: async () => [
      await T(300, 'පැය 1 මෙහෙ.', 92, { weight: 800 }),
      await T(404, 'ඉතිරි 23 — ඔබේ පිඟාවෙන්.', 92, { weight: 900, fill: GOLD }),
      await T(484, 'දිවීමට ගැලපෙන කැලරි ඉලක්කය — ලංකාවේ ආහාරවලින්ම සති 7ක වැඩසටහනක්.', 32, { fill: '#c7ccd3', weight: 700 }),
      await T(560, 'Your run is 1 hour. Your plate decides the other 23.', 36, { fill: CYAN, weight: 700, en: true }),
    ].join('\n'),
  },
  {
    code: 'KDW2', name: 'kottu-math', dark: true,
    body: async () => [
      await T(272, 'කි.මී. 3ක් දිව්වා = කැලරි 220', 66, { weight: 800 }),
      await T(356, 'චීස් කොත්තු පිඟාක් = කැලරි 850', 66, { weight: 800 }),
      await T(452, 'ඒ පිඟාව දැවෙන්න — කි.මී. 12ක් දිවන්න.', 68, { weight: 900, fill: GOLD }),
      await T(524, 'දිවීම නවත්තන්න එපා — පිඟාව හරි කරගන්න.', 34, { fill: '#c7ccd3', weight: 700 }),
      await T(588, 'One cheese kottu = a 12 km run. Fix the plate instead.', 34, { fill: CYAN, weight: 700, en: true }),
    ].join('\n'),
  },
  {
    code: 'KDW3', name: 'watch-stop-moment', dark: true,
    body: async () => [
      await T(296, 'දුවගෙන ඉවරද?', 86, { weight: 800 }),
      await T(390, 'Phone එකේ pace එක බැලුවා නම් —', 56, { weight: 800, fill: '#e8eaee' }),
      await T(478, 'දැන් බලන්න ඔබේ ප්ලේට් එක.', 70, { weight: 900, fill: GOLD }),
      await T(554, 'තත්පර 60කින් නොමිලේ කැලරි ඉලක්කය ලබාගන්න — QR එක scan කරන්න.', 32, { fill: '#c7ccd3', weight: 700 }),
      await T(612, 'Checked your pace? Now check your plate.', 34, { fill: CYAN, weight: 700, en: true }),
    ].join('\n'),
  },
  {
    code: 'KDW4', name: 'one-in-ten', dark: false,
    body: async () => [
      await T(292, 'වැඩිහිටියන් 10න් 1කට දියවැඩියාව.', 76, { weight: 800, fill: '#17181c' }),
      await T(396, 'වෙනස ඇත්තේ ඔබේ පිඟාවෙන්.', 82, { weight: 900, fill: GOLD_DEEP }),
      await T(474, 'දිනකට පැය 1ක් මෙහි — ඉතිරි 23ත් වැදගත්ම. ඔබට ගැලපෙන වැඩසටහන scan කරගන්න.', 32, { fill: '#4b4f56', weight: 700 }),
      await T(538, '1 in 10 Sri Lankan adults has diabetes (IDF 2024).', 32, { fill: '#256d85', weight: 700, en: true }),
    ].join('\n'),
  },
  {
    code: 'KDW5', name: 'price-forward', dark: true,
    body: async () => {
      const pricePer = await measurePerSize('රු 990', 900, SIN);
      const priceSize = Math.min(206, Math.floor(700 / pricePer));
      const priceW = Math.round(pricePer * priceSize);
      const afterX = 80 + priceW + 26;
      return [
        await T(256, 'දිවිගෙන ඥාතීන්ට විශේෂ මිලක්', 60, { weight: 800 }),
        `<text x="80" y="474" ${SIN} font-weight="900" font-size="${priceSize}" fill="${GOLD}">රු 990</text>`,
        `<text x="${afterX}" y="474" ${SIN} font-weight="700" font-size="58" fill="#e8eaee">/මාසය</text>`,
        `<text x="${afterX + 30}" y="368" ${SIN} font-weight="700" font-size="54" fill="#6b7280" text-decoration="line-through">රු 3,280</text>`,
        await T(568, 'පැය 24ක මිල ලොක් එකක් · පළමු දිවිගෙන 500ට මිල ජීවිත කාලයටම', 36, { fill: '#c7ccd3', weight: 700 }),
        await T(628, 'Runner&apos;s launch price — locked for 24 h after you scan.', 34, { fill: CYAN, weight: 700, en: true }),
      ].join('\n');
    },
  },
];

async function build() {
  const manifest = [];
  for (const d of designs) {
    const qr = await qrPanel(d.code);
    const body = await d.body();
    const strip = await offerStrip(d.dark);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_DEEP}"/>
    </linearGradient>
    <radialGradient id="bgGlow" cx="0.22" cy="0.3" r="0.9">
      <stop offset="0" stop-color="${d.dark ? '#1a1d23' : '#ffffff'}"/>
      <stop offset="1" stop-color="${d.dark ? DARK : LIGHT}"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${d.dark ? DARK : LIGHT}"/>
  <rect width="${W}" height="${H}" fill="url(#bgGlow)"/>
  <rect x="0" y="0" width="10" height="${H}" fill="url(#goldGrad)"/>
  ${brand(d.dark)}
  ${body}
  ${strip}
  ${qr}
</svg>`;
    const svgPath = join(OUT, `${d.code}-${d.name}.svg`);
    writeFileSync(svgPath, svg);

    const pngPath = join(OUT, `${d.code}-${d.name}.png`);
    await sharp(Buffer.from(svg), { density: 288 }).png().toFile(pngPath); // 7200×3600 ≈ 100 DPI @ 6×3 ft

    const meta = await sharp(pngPath).metadata();
    manifest.push({ ...d, svgPath, pngPath, px: `${meta.width}×${meta.height}` });
    console.log(`✓ ${d.code} ${d.name} → ${meta.width}×${meta.height}px`);
  }

  // preview sheet
  const cards = manifest.map((m) => `
    <figure>
      <img src="${m.svgPath.split('\\').pop()}" alt="${m.code} ${m.name}" loading="lazy" />
      <figcaption><b>${m.code}</b> · ${m.name} · QR → /jog?t=${m.code} · PNG ${m.px} (100 DPI @ 6×3 ft)</figcaption>
    </figure>`).join('\n');

  writeFileSync(join(OUT, 'preview.html'), `<!doctype html>
<html lang="si"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Runner banners — Kadawatha campaign</title>
<style>
  body{background:#0c0d10;color:#e8eaee;font-family:system-ui,sans-serif;margin:0;padding:32px}
  h1{font-size:20px}p{color:#9aa0a8;font-size:13px;max-width:860px;line-height:1.6}
  figure{margin:0 0 40px}img{width:100%;max-width:1200px;border-radius:12px;border:1px solid #ffffff22}
  figcaption{font-size:12px;color:#9aa0a8;padding-top:8px}
</style></head><body>
<h1>Runner's Plate — කඩවත jogging-track banners (6×3 ft)</h1>
<p>Print the <b>SVG</b> where the shop accepts vector; else the <b>PNG</b> (7200×3600 px ≈ 100 DPI at 183×91 cm —
fine for flex viewed from ≥1 m). QR is 30.5 cm on the print → scans at ~3 m. PVC flex, UV inks, eyelets every 50 cm +
wind slits (Oct–Nov inter-monsoon). Test-scan each printed banner at 1 m / 2 m / 3 m with one Android + one iPhone
before install. Mount at 1.2–1.6 m height near rest/stretch/water points, never mid-track. Kadawatha = KDW codes;
each banner's QR is unique so weekly scan counts tell you which creative wins.</p>
${cards}
</body></html>`);
  console.log('✓ preview.html');
}

build().catch((e) => { console.error(e); process.exit(1); });
