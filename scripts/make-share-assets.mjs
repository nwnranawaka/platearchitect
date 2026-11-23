// Brand favicon + OG banner regeneration (2026-11-24).
// favicon-48.png rebuilt from the official leaf logo on the forest tile;
// og-banner.jpg rebuilt as the 1200×630 share card (brand + positioning).
import sharp from 'sharp';

const LOGO = 'public/brand/founder-logo.png';

// ── favicon-48.png: logo centered on the forest rounded tile ──
const tile = await sharp({
  create: { width: 48, height: 48, channels: 4, background: { r: 7, g: 24, b: 15, alpha: 1 } },
})
  .composite([
    {
      input: Buffer.from(
        `<svg width="48" height="48"><rect x="0" y="0" width="48" height="48" rx="10" fill="#07180F"/><rect x="0.5" y="0.5" width="47" height="47" rx="9.5" fill="none" stroke="rgba(200,241,105,0.35)"/></svg>`
      ),
      top: 0, left: 0,
    },
    { input: await sharp(LOGO).resize(36, 26, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(), top: 11, left: 6 },
  ])
  .png()
  .toBuffer();
await sharp(tile).toFile('public/icons/favicon-48.png');
await sharp(tile).resize(32, 32).png().toFile('public/favicon.ico.png').catch(() => {});
console.log('favicon-48 rebuilt');

// ── og-banner.jpg: 1200×630 — brand lockup + positioning + proof chips ──
const W = 1200, H = 630;
const bannerSvg = Buffer.from(`
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="glow" cx="50%" cy="42%" r="75%">
      <stop offset="0%" stop-color="#0B2E1F"/>
      <stop offset="100%" stop-color="#07180F"/>
    </radialGradient>
    <linearGradient id="lime" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#A9D94A"/><stop offset="100%" stop-color="#C8F169"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <circle cx="${W * 0.82}" cy="${H * 0.2}" r="260" fill="rgba(200,241,105,0.06)"/>
  <circle cx="${W * 0.12}" cy="${H * 0.85}" r="200" fill="rgba(143,232,176,0.05)"/>
  <rect x="0" y="0" width="${W}" height="6" fill="url(#lime)"/>
  <text x="600" y="150" text-anchor="middle" font-family="Georgia, serif" font-size="30" letter-spacing="6" fill="#C8F169">PLATE  ARCHITECT</text>
  <text x="600" y="262" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="58" fill="#FAF6EC">Lose Weight Eating</text>
  <text x="600" y="330" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="58" fill="#FAF6EC">The Food You Love.</text>
  <text x="600" y="392" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="30" fill="#C8F169">No Starving. No Bland Salads.</text>
  <text x="600" y="448" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" fill="#C9C9B2">810 audited recipes · 29-gate clinical verification · Sri Lanka first</text>
  <rect x="400" y="492" width="400" height="52" rx="26" fill="#C8F169"/>
  <text x="600" y="527" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="22" fill="#0A2415">FREE 2-MINUTE ASSESSMENT</text>
  <text x="600" y="586" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="16" fill="rgba(255,255,255,0.45)">platearchitect.com</text>
</svg>`);

// place the leaf emblem above the wordmark
const emblem = await sharp(LOGO).resize(120, 88, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
await sharp(bannerSvg)
  .composite([{ input: emblem, top: 40, left: (W - 120) / 2 }])
  .jpeg({ quality: 88 })
  .toFile('public/og-banner.jpg');
console.log('og-banner rebuilt');
