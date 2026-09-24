#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════
// PLATE ARCHITECT — brand foundry (single source of truth)
// Generates every logo asset from computed drafting geometry.
// Run: node brand/foundry.mjs           → writes brand/logo/*.svg
//      node brand/foundry.mjs --qa      → also rasterizes QA sheets
//      node brand/foundry.mjs --png     → also rasterizes production PNGs
//
// Concept: "The Drafted Plate" — a plate drawn as an architectural
// technical drawing. Rim = wall (heavy). Well = hairline. Sections
// = full cross, four quadrants (the quartered precision plate).
// Center = gold origin datum where every audit measurement starts.
// The dimension line is reserved for the detailed/large-format
// variant. Wordmark = custom geometric caps in a title block:
// PLATE (tracked) centered over ARCHITECT (tight) — pyramid.
// The A crossbar is a dimension line: ink bar, gold overshoot
// stubs + end ticks tucked under the letter.
// ═══════════════════════════════════════════════════════════════
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'brand', 'logo');
mkdirSync(OUT, { recursive: true });

// ── Brand tokens (must stay in sync with docs/BRAND_IDENTITY.md) ──
const INK = '#050507';       // drafting ink (deployed app ink)
const PAPER = '#FAF7F0';     // warm drafting paper
const GOLD = '#D4AF37';      // datum gold (deployed brand gold)
const GOLD_DEEP = '#A97F1E'; // gold accents on light paper (contrast)
const BLUEPRINT = '#2B4FC4'; // secondary mode (print / light surfaces)

const f = (n) => Math.round(n * 100) / 100;

// ═══════════════════════════════════════════════════════════════
// 1. THE MARK — "The Drafted Plate" (viewBox 0 0 240 240)
// ═══════════════════════════════════════════════════════════════
function plateMark({ ink = 'currentColor', gold = 'currentColor', dim = false, hatch = false } = {}) {
  const parts = [];
  if (hatch) {
    // architectural poché on the lower-left + lower-right quadrants
    // (the vegetable half) — large formats only
    const lines = [];
    for (let x = 52; x <= 188; x += 11) {
      const dy = Math.sqrt(Math.max(0, 70 * 70 - (x - 120) * (x - 120)));
      if (dy > 4) lines.push(`<line x1="${x}" y1="120" x2="${x}" y2="${f(120 + dy)}"/>`);
    }
    parts.push(`<g stroke="${ink}" stroke-width="1.4" opacity="0.3" clip-path="url(#wellClip)">${lines.join('')}</g>`);
  }
  parts.push(`<circle cx="120" cy="120" r="92" fill="none" stroke="${ink}" stroke-width="9"/>`);
  parts.push(`<circle cx="120" cy="120" r="70" fill="none" stroke="${ink}" stroke-width="2.75"/>`);
  parts.push(`<line x1="50" y1="120" x2="190" y2="120" stroke="${ink}" stroke-width="2.75"/>`);
  parts.push(`<line x1="120" y1="50" x2="120" y2="190" stroke="${ink}" stroke-width="2.75"/>`);
  parts.push(`<circle cx="120" cy="120" r="6.5" fill="${gold}"/>`);
  if (dim) {
    // dimension BELOW the plate (title-block convention): extension
    // lines drop from just outside the rim tangents; solid gold line,
    // outward arrowheads, no gaps — unambiguous at a glance.
    const ah = (x, y, s) => `<path d="M ${x} ${y} l ${15 * s} -5 l 0 10 Z" fill="${gold}"/>`;
    parts.push(`<line x1="24" y1="216" x2="24" y2="230" stroke="${ink}" stroke-width="2"/>`);
    parts.push(`<line x1="216" y1="216" x2="216" y2="230" stroke="${ink}" stroke-width="2"/>`);
    parts.push(`<line x1="24" y1="224" x2="216" y2="224" stroke="${gold}" stroke-width="3"/>`);
    parts.push(ah(24, 224, 1) + ah(216, 224, -1));
  }
  const defs = hatch
    ? `<defs><clipPath id="wellClip"><circle cx="120" cy="120" r="68.6"/></clipPath></defs>`
    : '';
  return `${defs}<g>${parts.join('\n')}</g>`;
}

// favicon / app-icon variant: thick strokes, no hairlines, no dimension.
// `safe` shrinks the mark inside the 80% maskable safe-zone circle.
function plateIcon({ bg = INK, line = PAPER, dot = GOLD, safe = false } = {}) {
  const m = safe
    ? `<g transform="translate(120 120) scale(0.72) translate(-120 -120)">
<circle cx="120" cy="120" r="88" fill="none" stroke="${line}" stroke-width="24"/>
<line x1="36" y1="120" x2="204" y2="120" stroke="${line}" stroke-width="15"/>
<line x1="120" y1="36" x2="120" y2="204" stroke="${line}" stroke-width="15"/>
<circle cx="120" cy="120" r="16" fill="${dot}"/></g>`
    : `<circle cx="120" cy="120" r="88" fill="none" stroke="${line}" stroke-width="20"/>
<line x1="32" y1="120" x2="208" y2="120" stroke="${line}" stroke-width="13"/>
<line x1="120" y1="32" x2="120" y2="208" stroke="${line}" stroke-width="13"/>
<circle cx="120" cy="120" r="15" fill="${dot}"/>`;
  return `<rect x="10" y="10" width="220" height="220" rx="${safe ? 0 : 56}" fill="${bg}"/>${m}`;
}

// ═══════════════════════════════════════════════════════════════
// 2. THE WORDMARK — custom geometric caps, blueprint title block
// ═══════════════════════════════════════════════════════════════
// Cap 100, pen 17, explicit geometry — no font dependency.
function glyphs(ink = 'currentColor', gold = ink) {
  const g = {};

  // P — stem + bowl band
  g.P = { w: 76, svg: `<path d="M8.5 8.5 H42 A25.5 25.5 0 0 1 42 59.5 H8.5" fill="none" stroke="${ink}" stroke-width="17"/><rect x="0" y="0" width="17" height="100" fill="${ink}"/>` };

  // L
  g.L = { w: 62, svg: `<path d="M8.5 0 V100 M0 91.5 H62" fill="none" stroke="${ink}" stroke-width="17"/>` };

  // A — width 96. Pointed apex overshoots cap by 1.5 (optical). Wider
  // feet + bigger counter to balance the dense apex. Gold dimension
  // stubs + end ticks drawn FIRST, tucked under the ink: gold shows
  // only where the crossbar exits the letter. Applied to EVERY A.
  g.A = { w: 96, svg: `<rect x="12" y="66.5" width="30" height="7" fill="${gold}"/>
<rect x="54" y="66.5" width="30" height="7" fill="${gold}"/>
<rect x="10.5" y="63" width="3" height="14.5" fill="${gold}"/>
<rect x="82.5" y="63" width="3" height="14.5" fill="${gold}"/>
<path fill-rule="evenodd" fill="${ink}" d="M4 100 L48 -1.5 L92 100 L64 100 L48 35 L32 100 Z M33.5 64 L48 39.5 L62.5 64 Z"/>
<rect x="33" y="63.5" width="30" height="13.5" fill="${ink}"/>` };

  // T
  g.T = { w: 64, svg: `<path d="M0 8.5 H64 M32 8.5 V100" fill="none" stroke="${ink}" stroke-width="17"/>` };

  // E
  g.E = { w: 62, svg: `<path d="M8.5 0 V100 M0 8.5 H62 M0 50.5 H54 M0 91.5 H62" fill="none" stroke="${ink}" stroke-width="17"/>` };

  // R — P + leg, junction tucked clean under the bowl, horizontal foot
  g.R = { w: 76, svg: `<path d="M8.5 8.5 H42 A25.5 25.5 0 0 1 42 59.5 H8.5" fill="none" stroke="${ink}" stroke-width="17"/><rect x="0" y="0" width="17" height="100" fill="${ink}"/><path d="M31 56 L46 56 L72 100 H53 Z" fill="${ink}"/>` };

  // C — explicit band polygon (outer arc r40, inner r23, flat parallel
  // terminals, 58° half-angle aperture) — no blobby butt caps.
  {
    const cx = 40, cy = 50, rO = 40, rI = 23, a = 58 * Math.PI / 180;
    const oX = cx + rO * Math.cos(a), oYt = cy - rO * Math.sin(a), oYb = cy + rO * Math.sin(a);
    const iX = cx + rI * Math.cos(a), iYt = cy - rI * Math.sin(a), iYb = cy + rI * Math.sin(a);
    g.C = { w: 80, svg: `<path fill="${ink}" d="M${f(oX)} ${f(oYt)} A${rO} ${rO} 0 1 0 ${f(oX)} ${f(oYb)} L${f(iX)} ${f(iYb)} A${rI} ${rI} 0 1 1 ${f(iX)} ${f(iYt)} Z"/>` };
  }

  // H
  g.H = { w: 68, svg: `<path d="M8.5 0 V100 M59.5 0 V100 M8.5 50.5 H59.5" fill="none" stroke="${ink}" stroke-width="17"/>` };

  // I
  g.I = { w: 17, svg: `<path d="M8.5 0 V100" fill="none" stroke="${ink}" stroke-width="17"/>` };

  return g;
}

// Lay a word out with tracking + per-pair kerning overrides.
function setLine(word, gap, { ink = 'currentColor', gold = ink, kern = {} } = {}) {
  const g = glyphs(ink, gold);
  const letters = [...word].map((ch) => g[ch]);
  let x = 0;
  const body = letters.map((l, i) => {
    const s = `<g transform="translate(${f(x)} 0)">${l.svg}</g>`;
    const pair = word.slice(i, i + 2);
    x += l.w + gap + (kern[pair] ?? 0);
    return s;
  }).join('\n');
  return { width: x - gap, svg: body };
}

// Kerning for ARCHITECT at tight setting (units at cap 100)
const KERN_ARCH = { AR: 2, RC: -4, CH: 2, HI: 10, IT: 2, TE: 4, EC: -2, CT: -2 };

// Title block: PLATE tracked over ARCHITECT tight, centered (pyramid).
// The gold dimension crossbar appears on every A — systematic motif.
function wordmarkBlock({ ink = 'currentColor', gold = 'currentColor', gapTop = 26, gapBottom = 14, leading = 36 } = {}) {
  const l1 = setLine('PLATE', gapTop, { ink, gold });
  const l2 = setLine('ARCHITECT', gapBottom, { ink, gold, kern: KERN_ARCH });
  const h = 100 * 2 + leading;
  const body = `<g transform="translate(${f((l2.width - l1.width) / 2)} 0)">${l1.svg}</g>
<g transform="translate(0 ${100 + leading})">${l2.svg}</g>`;
  return { width: l2.width, height: h, svg: body, w1: l1.width, w2: l2.width };
}

// ═══════════════════════════════════════════════════════════════
// 3. ASSEMBLY
// ═══════════════════════════════════════════════════════════════
const svgDoc = (w, h, body, { desc = '' } = {}) =>
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" role="img" aria-label="Plate Architect${desc}">
${body}
</svg>`;

const files = {};

// — mark family —
files['pa-mark.svg'] = svgDoc(240, 240, plateMark({ ink: INK, gold: GOLD_DEEP }), { desc: ' mark' });
files['pa-mark-reversed.svg'] = svgDoc(240, 240, plateMark({ ink: PAPER, gold: GOLD }), { desc: ' mark' });
files['pa-mark-blueprint.svg'] = svgDoc(240, 240, `<rect width="240" height="240" fill="${BLUEPRINT}"/>${plateMark({ ink: PAPER, gold: PAPER })}`, { desc: ' blueprint mark' });
files['pa-mark-detailed.svg'] = svgDoc(240, 282, `<g transform="translate(0 -21)">${plateMark({ ink: INK, gold: GOLD_DEEP, dim: true, hatch: true })}</g>`, { desc: ' detailed mark' });
files['pa-mark-mono.svg'] = svgDoc(240, 240, plateMark({ ink: 'currentColor', gold: 'currentColor' }), { desc: ' monochrome mark' });

// — wordmark family —
{
  const wm = wordmarkBlock({ ink: INK, gold: GOLD_DEEP });
  files['pa-wordmark.svg'] = svgDoc(wm.width, wm.height, wm.svg, { desc: ' wordmark' });
}
{
  const wm = wordmarkBlock({ ink: PAPER, gold: GOLD });
  files['pa-wordmark-reversed.svg'] = svgDoc(wm.width, wm.height, wm.svg, { desc: ' wordmark' });
}
{
  // single-line wordmark for the navbar: PLATE ARCHITECT
  const l1 = setLine('PLATE', 30, { ink: PAPER, gold: GOLD });
  const l2 = setLine('ARCHITECT', 8, { ink: PAPER, gold: GOLD, kern: KERN_ARCH });
  const body = `<g>${l1.svg}</g><g transform="translate(${f(l1.width + 46)} 0)">${l2.svg}</g>`;
  files['pa-wordmark-oneline-reversed.svg'] = svgDoc(l1.width + 46 + l2.width, 100, body, { desc: ' wordmark' });
}

// — primary horizontal lockup: mark + title block —
function lockup({ ink, gold }) {
  const mark = plateMark({ ink, gold });
  const wm = wordmarkBlock({ ink, gold });
  const scale = 188 / 240;
  const body = `<g transform="translate(4 ${f((wm.height - 240 * scale) / 2)}) scale(${f(scale)})">${mark}</g>
<g transform="translate(${f(4 + 240 * scale + 54)} 0)">${wm.svg}</g>`;
  return { W: 4 + 240 * scale + 54 + wm.width + 4, H: wm.height + 8, body };
}
{
  const l = lockup({ ink: INK, gold: GOLD_DEEP });
  files['pa-lockup.svg'] = svgDoc(l.W, l.H, l.body, { desc: ' logo' });
}
{
  const l = lockup({ ink: PAPER, gold: GOLD });
  files['pa-lockup-reversed.svg'] = svgDoc(l.W, l.H, l.body, { desc: ' logo' });
}

// — stacked lockup (og-image, email, sticker) —
{
  const mark = plateMark({ ink: PAPER, gold: GOLD });
  const wm = wordmarkBlock({ ink: PAPER, gold: GOLD });
  const gapY = 78;
  const body = `<g transform="translate(${f((wm.width - 240) / 2)} 0)">${mark}</g>
<g transform="translate(0 ${240 + gapY})">${wm.svg}</g>`;
  files['pa-lockup-stacked-reversed.svg'] = svgDoc(wm.width, 240 + gapY + wm.height, body, { desc: ' stacked logo' });
}

// — favicon / app icons —
files['favicon.svg'] = svgDoc(240, 240, plateIcon(), { desc: ' icon' });
files['favicon-blueprint.svg'] = svgDoc(240, 240, plateIcon({ bg: BLUEPRINT, line: PAPER, dot: PAPER }), { desc: ' icon' });
files['maskable.svg'] = svgDoc(240, 240, plateIcon({ safe: true }), { desc: ' maskable icon' });

// — write everything —
for (const [name, body] of Object.entries(files)) writeFileSync(join(OUT, name), body + '\n', 'utf8');
console.log(`foundry: wrote ${Object.keys(files).length} SVGs → brand/logo/`);

// ═══════════════════════════════════════════════════════════════
// QA sheets — light assets on paper, dark assets on ink, plus
// small-size legibility strips (48 / 32 / 24 px).
// ═══════════════════════════════════════════════════════════════
if (process.argv.includes('--qa')) {
  const { default: sharp } = await import('sharp');
  const strip = (inner, w, h) => (scale, label, bg) =>
    `<g transform="translate(0 ${0})"><rect width="${f(w * scale)}" height="${f(h * scale + 34)}" fill="${bg}"/>
<g transform="translate(0 26) scale(${f(scale)})">${inner}</g>
<text x="6" y="18" font-family="monospace" font-size="15" fill="#888">${label}</text></g>`;

  const mk = (name, bgFill) => {
    const src = files[name];
    const [w, h] = src.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
    const inner = src.replace(/<\/?svg[^>]*>/g, '');
    const rows = [
      { s: Math.min(1, 760 / w), label: `${name} @100%` },
      { s: 96 / h, label: '96px height' },
      { s: 48 / h, label: '48px height' },
      { s: 32 / h, label: '32px height' },
    ];
    const body = rows.map((r, i) =>
      `<g transform="translate(40 ${i * (h * r.s + 70) + 50})">${strip(inner, w, h)(r.s, r.label, bgFill)}</g>`
    ).join('\n');
    const H = rows.reduce((s, r) => s + h * r.s + 70, 40) + 20;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${f(H)}" width="900" height="${f(H)}">
<rect width="900" height="${f(H)}" fill="${bgFill}"/>${body}</svg>`;
  };

  writeFileSync(join(OUT, '_qa-light.svg'), mk('pa-lockup.svg', '#EDE9E0'));
  writeFileSync(join(OUT, '_qa-dark.svg'), mk('pa-lockup-reversed.svg', INK));
  writeFileSync(join(OUT, '_qa-mark.svg'), mk('pa-mark-detailed.svg', '#EDE9E0'));
  writeFileSync(join(OUT, '_qa-icon.svg'), mk('favicon.svg', '#EDE9E0'));
  // glyph parade at large scale for letterform inspection
  {
    const gl = glyphs(INK, GOLD_DEEP);
    let x = 0;
    const body = Object.entries(gl).map(([ch, l]) => {
      const s = `<g transform="translate(${x} 0)">${l.svg}</g><text x="${x + l.w / 2}" y="140" font-family="monospace" font-size="22" fill="#999" text-anchor="middle">${ch}</text>`;
      x += l.w + 46;
      return s;
    }).join('\n');
    const qaGlyphs = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x - 46} 150" width="${x - 46}" height="150"><rect width="${x - 46}" height="150" fill="#EDE9E0"/>${body}</svg>`;
    writeFileSync(join(OUT, '_qa-glyphs.svg'), qaGlyphs);
  }
  // rasterize
  const { readFileSync } = await import('node:fs');
  for (const n of ['_qa-light', '_qa-dark', '_qa-mark', '_qa-icon', '_qa-glyphs']) {
    await sharp(readFileSync(join(OUT, `${n}.svg`))).png().toFile(join(OUT, `${n}.png`));
  }
  console.log('foundry: QA sheets → brand/logo/_qa-*.png');
}

// ═══════════════════════════════════════════════════════════════
// Production PNGs — drop-in replacements for public/icons/* plus
// an og-preview. Run with --png.
// ═══════════════════════════════════════════════════════════════
if (process.argv.includes('--png')) {
  const { default: sharp } = await import('sharp');
  const { readFileSync } = await import('node:fs');
  const PNG = join(ROOT, 'brand', 'logo', 'png');
  mkdirSync(PNG, { recursive: true });
  const r = (name) => readFileSync(join(OUT, name));
  const png = async (name, size, out, opts = {}) =>
    await sharp(r(name), { density: 384 }).resize(size, size, opts).png().toFile(join(PNG, out));

  await png('favicon.svg', 512, 'icon-512.png');
  await png('favicon.svg', 192, 'icon-192.png');
  await png('favicon.svg', 48, 'favicon-48.png');
  await png('favicon.svg', 180, 'apple-touch-icon.png');
  await png('maskable.svg', 512, 'maskable-512.png');
  await png('favicon.svg', 1024, 'icon-1024.png');

  // og preview 1200×630 — stacked lockup centered on ink, hairline
  // dimension rule beneath (paths only, no font dependency)
  {
    const mark = plateMark({ ink: PAPER, gold: GOLD });
    const wm = wordmarkBlock({ ink: PAPER, gold: GOLD });
    const scale = 0.62;
    const blockW = wm.width * scale;
    const markS = 0.62;
    const cx = 600;
    const markTop = 96;
    const wmTop = markTop + 240 * markS + 64;
    const totalH = wmTop + wm.height * scale;
    const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
<rect width="1200" height="630" fill="${INK}"/>
<g transform="translate(${f(cx - 120 * markS)} ${markTop}) scale(${f(markS)})">${mark}</g>
<g transform="translate(${f(cx - blockW / 2)} ${wmTop}) scale(${f(scale)})">${wm.svg}</g>
<line x1="${f(cx - blockW / 2)}" y1="${f(totalH + 76)}" x2="${f(cx - 96)}" y2="${f(totalH + 76)}" stroke="#F5C84C" stroke-width="4"/>
<line x1="${f(cx + 96)}" y1="${f(totalH + 76)}" x2="${f(cx + blockW / 2)}" y2="${f(totalH + 76)}" stroke="#F5C84C" stroke-width="4"/>
</svg>`;
    await sharp(Buffer.from(og)).png().toFile(join(PNG, 'og-preview.png'));
  }
  console.log('foundry: production PNGs → brand/logo/png/');
}
