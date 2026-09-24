// PLATE ARCHITECT — campaign poster/banner/logo generator + PNG export
// Run: node marketing/posters/generate.mjs
// Brand tokens mirror src/app/globals.css ("God Mode" palette).
// PNG export requires sharp (present in node_modules).
import { writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));
const INK = "#050507", PANEL = "#0c0d10", GOLD = "#d4af37", GOLD_L = "#f5c84c", CYAN = "#00e5ff", PAPER = "#f5f5f7";
const FONT = "'Space Grotesk','Segoe UI',Arial,sans-serif";

const bg = (w, h, frame = true) => `
  <defs>
    <radialGradient id="gGold" cx="82%" cy="-8%" r="70%">
      <stop offset="0%" stop-color="${GOLD}" stop-opacity="0.20"/>
      <stop offset="60%" stop-color="${GOLD}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gCyan" cx="-8%" cy="108%" r="65%">
      <stop offset="0%" stop-color="${CYAN}" stop-opacity="0.12"/>
      <stop offset="60%" stop-color="${CYAN}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldText" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f7e08b"/><stop offset="45%" stop-color="${GOLD}"/><stop offset="100%" stop-color="${GOLD_L}"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="${INK}"/>
  <rect width="${w}" height="${h}" fill="url(#gGold)"/>
  <rect width="${w}" height="${h}" fill="url(#gCyan)"/>
  ${frame ? `<rect x="28" y="28" width="${w - 56}" height="${h - 56}" fill="none" stroke="${GOLD}" stroke-opacity="0.35" stroke-width="2" rx="24"/>` : ""}`;

const logo = (x, y, s = 1) => `
  <g transform="translate(${x},${y}) scale(${s})">
    <circle cx="26" cy="26" r="24" fill="none" stroke="${GOLD}" stroke-width="3"/>
    <path d="M10 30 L22 42 L44 14" fill="none" stroke="${CYAN}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;

const footer = (w, h, tag) => `
  ${logo(64, h - 116, 0.9)}
  <text x="130" y="${h - 82}" font-family=${JSON.stringify(FONT)} font-size="30" font-weight="700" fill="${PAPER}" letter-spacing="4">PLATE ARCHITECT</text>
  <text x="${w - 64}" y="${h - 82}" text-anchor="end" font-family=${JSON.stringify(FONT)} font-size="30" fill="${GOLD}" font-weight="600">platearchitect.com</text>
  <text x="64" y="${h - 44}" font-family=${JSON.stringify(FONT)} font-size="20" fill="${PAPER}" opacity="0.45">${tag}</text>`;

const wrap = (text, max) => {
  const words = text.split(" "); const lines = []; let cur = "";
  for (const wd of words) {
    if ((cur + " " + wd).trim().length > max) { lines.push(cur.trim()); cur = wd; } else cur += " " + wd;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
};

// ── Square/vertical posters (flow layout, top-anchored, auto-fit) ──────────
function poster({ file, w = 1080, h = 1080, kicker, kickerColor = CYAN, headline, headlineSize = 92, sub, chip, cta, urgency }, tag) {
  const wrapMax = Math.round(w / 68);
  const headLines = wrap(headline, wrapMax);
  const subLines = sub ? wrap(sub, Math.round(wrapMax * 2.4)) : [];
  const TOP = 170;
  const avail = h - TOP - 230;
  let hs = [92, 84, 76, 70, 64, 56].find(
    (s) => headLines.length * (s + 14) + subLines.length * 48 + (chip ? 96 : 0) + (urgency ? 44 : 0) + (cta ? 118 : 0) <= avail
  ) ?? 56;

  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`];
  parts.push(bg(w, h));
  parts.push(`<text x="64" y="120" font-family=${JSON.stringify(FONT)} font-size="28" font-weight="700" fill="${kickerColor}" letter-spacing="8">${kicker}</text>`);
  let y = TOP;
  headLines.forEach((ln) => { y += hs + 14; parts.push(`<text x="64" y="${y}" font-family=${JSON.stringify(FONT)} font-size="${hs}" font-weight="800" fill="url(#goldText)">${ln}</text>`); });
  y += 40;
  subLines.forEach((ln) => { y += 48; parts.push(`<text x="64" y="${y}" font-family=${JSON.stringify(FONT)} font-size="34" fill="${PAPER}" opacity="0.85">${ln}</text>`); });
  if (chip) {
    y += 40;
    const cw = 60 + chip.length * 15, chh = 58;
    parts.push(`<rect x="64" y="${y}" width="${Math.min(cw, w - 128)}" height="${chh}" rx="${chh / 2}" fill="none" stroke="${GOLD}" stroke-width="2.5"/>
    <text x="${64 + Math.min(cw, w - 128) / 2}" y="${y + chh / 2 + 10}" text-anchor="middle" font-family=${JSON.stringify(FONT)} font-size="26" font-weight="700" fill="${GOLD_L}" letter-spacing="1">${chip}</text>`);
    y += chh;
  }
  if (cta) {
    const cw = Math.min(w - 128, 120 + cta.length * 16);
    const cy = Math.min(y + 34, h - 170 - 84);
    parts.push(`<rect x="64" y="${cy}" width="${cw}" height="84" rx="42" fill="url(#goldText)"/>
    <text x="${64 + cw / 2}" y="${cy + 54}" text-anchor="middle" font-family=${JSON.stringify(FONT)} font-size="32" font-weight="800" fill="${INK}">${cta}</text>`);
    if (urgency) parts.push(`<text x="64" y="${cy + 84 + 40}" font-family=${JSON.stringify(FONT)} font-size="24" font-weight="600" fill="${CYAN}">${urgency}</text>`);
  } else if (urgency) {
    parts.push(`<text x="64" y="${Math.min(y + 40, h - 130)}" font-family=${JSON.stringify(FONT)} font-size="24" font-weight="600" fill="${CYAN}">${urgency}</text>`);
  }
  parts.push(footer(w, h, tag));
  parts.push(`</svg>`);
  writeFileSync(join(OUT, file), parts.join("\n"));
  console.log("wrote", file);
}

// ── Wide banners (centered content, optional safe area, e.g. YouTube TV crop) ──
function banner({ file, w, h, safeW = w, safeH = h, kicker, kickerColor = CYAN, headline, sub, chip, cta, maxHead = 88, tag }) {
  const headLines = wrap(headline, Math.max(14, Math.round(safeW * 0.92 / (maxHead * 0.52))));
  const subLines = sub ? wrap(sub, Math.round(safeW * 0.92 / 17)) : [];
  const sizes = [maxHead, 80, 72, 64, 56, 48];
  const budget = safeH - 120;
  const total = (hs) => 44 + 14 + headLines.length * (hs + 12) + (subLines.length ? 26 + subLines.length * 42 : 0) + (chip ? 30 + 56 : 0) + (cta ? 40 + 68 : 0);
  const hs = sizes.find((s) => total(s) <= budget) ?? sizes[sizes.length - 1];

  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`];
  parts.push(bg(w, h, false));
  const x0 = (w - safeW) / 2, cx = w / 2;
  let y = (h - total(hs)) / 2;
  parts.push(`<text x="${cx}" y="${y + 26}" text-anchor="middle" font-family=${JSON.stringify(FONT)} font-size="26" font-weight="700" fill="${kickerColor}" letter-spacing="10">${kicker}</text>`);
  y += 44 + 14;
  headLines.forEach((ln) => { y += hs + 12; parts.push(`<text x="${cx}" y="${y}" text-anchor="middle" font-family=${JSON.stringify(FONT)} font-size="${hs}" font-weight="800" fill="url(#goldText)">${ln}</text>`); });
  if (subLines.length) { y += 26; subLines.forEach((ln) => { y += 42; parts.push(`<text x="${cx}" y="${y}" text-anchor="middle" font-family=${JSON.stringify(FONT)} font-size="30" fill="${PAPER}" opacity="0.85">${ln}</text>`); }); }
  if (chip) {
    y += 30;
    const cw = 60 + chip.length * 15, chh = 56;
    parts.push(`<rect x="${cx - cw / 2}" y="${y}" width="${cw}" height="${chh}" rx="${chh / 2}" fill="none" stroke="${GOLD}" stroke-width="2.5"/>
    <text x="${cx}" y="${y + chh / 2 + 9}" text-anchor="middle" font-family=${JSON.stringify(FONT)} font-size="24" font-weight="700" fill="${GOLD_L}" letter-spacing="1">${chip}</text>`);
    y += chh;
  }
  if (cta) {
    y += 40;
    const cw = 140 + cta.length * 15, ch = 68;
    parts.push(`<rect x="${cx - cw / 2}" y="${y}" width="${cw}" height="${ch}" rx="${ch / 2}" fill="url(#goldText)"/>
    <text x="${cx}" y="${y + ch / 2 + 10}" text-anchor="middle" font-family=${JSON.stringify(FONT)} font-size="28" font-weight="800" fill="${INK}" letter-spacing="2">${cta}</text>`);
  }
  if (tag) parts.push(`<text x="${x0 + 48}" y="${h - 36}" font-family=${JSON.stringify(FONT)} font-size="19" fill="${PAPER}" opacity="0.4">${tag}</text>`);
  parts.push(`</svg>`);
  writeFileSync(join(OUT, file), parts.join("\n"));
  console.log("wrote", file);
}

const TAG = "General wellness info, not medical advice.";

// Square campaign posters
poster({ file: "poster-01-launch.svg", kicker: "LAUNCHING TODAY", headline: "The AI nutritionist that audits its own work.", sub: "27 evidence-based gates. Plans that fail never reach your plate.", cta: "PLATEARCHITECT.COM" }, TAG);
poster({ file: "poster-02-27gates.svg", kicker: "THE AUDIT ENGINE", headline: "Every plan survives 27 checks. Yours included.", sub: "Calories. Macros. Micronutrient floors. Sodium ceilings. NASM/ACSM-aligned bands.", cta: "SEE ALL 27 GATES" }, TAG);
poster({ file: "poster-03-weather.svg", kicker: "WEATHER-AWARE", headline: "34°C outside. Your dinner already knew.", sub: "Heatwave? Lighter, hydrating meals. Cold snap? Slow carbs, warm bowls. Same audited macros.", cta: "TRY IT IN A HEATWAVE" }, TAG);
poster({ file: "poster-04-founder-offer.svg", kicker: "FOUNDING MEMBERS", headline: "$9.99/mo, locked forever.", sub: "10,000 founding spots. The counter on our site is real — we don't do fake urgency.", cta: "CLAIM YOUR SPOT" }, TAG);
poster({ file: "poster-05-local-foods.svg", kicker: "COUNTRY-REAL FOODS", headline: "Foods you can actually buy. In your country.", sub: "No internet-quinoa. Your plan is built from your supermarkets, then audited.", cta: "BUILD MY WEEK" }, TAG);
poster({ file: "poster-06-rejection.svg", kicker: "BUILD IN PUBLIC", headline: "41% of our AI's drafts don't survive.", sub: "Our audit engine rejects its own work weekly. You only ever see the survivors.", cta: "READ THE NUMBERS" }, TAG);
poster({ file: "story-01-launch.svg", w: 1080, h: 1920, kicker: "NOW LIVE", headline: "Stop guessing. Start auditing.", headlineSize: 110, sub: "Audited 7-day meal plans from foods actually sold where you live. Weather-aware. $9.99/mo founding rate.", cta: "SWIPE UP" }, TAG);

// ── 7-DAY SALES SPRINT posters (one hero offer per day) ────────────────────
poster({ file: "sales-day1-launch.svg", kicker: "SALE DAY 1 · LAUNCH WEEK", kickerColor: GOLD, headline: "The founder rate is live.", sub: "Audited 7-day meal plans built from foods actually sold in your country. Weather-aware. NASM-aligned.", chip: "$9.99/MO · LOCKED FOR LIFE · CANCEL ANYTIME", cta: "CLAIM YOUR FOUNDING SPOT", urgency: "Live counter on site — spots are limited" }, TAG);
poster({ file: "sales-day2-urgency.svg", kicker: "SALE DAY 2 · 65% OFF", headline: "Founding spots don't wait.", sub: "The $9.99 rate exists once. When the counter fills, it's gone for everyone after you.", chip: "WAS $29/MO → NOW $9.99 · 65% OFF", cta: "LOCK MY RATE", urgency: "Live counter: platearchitect.com" }, TAG);
poster({ file: "sales-day3-proof.svg", kicker: "SALE DAY 3 · PROOF", headline: "22/27 checks passed. Before you saw it.", sub: "Calories, macros, micronutrient floors, NASM/ACSM bands — the engine rejects ~41% of its own drafts.", chip: "AUDITED. NOT GUESSED.", cta: "GET YOUR AUDITED PLAN", urgency: "Free assessment · plan in ~60 seconds" }, TAG);
poster({ file: "sales-day4-weather.svg", kicker: "SALE DAY 4 · WEATHER-AWARE", headline: "24.2°C in New York. Your plan noticed.", sub: "Heatwaves get cooling foods. Cold snaps get stews. Macros stay audited — the cooking fits the sky.", chip: "THE ONLY PLAN THAT SYNCS TO LIVE WEATHER", cta: "TRY WEATHER-AWARE PLANNING", urgency: "Live weather sync · every city, every day" }, TAG);
poster({ file: "sales-day5-money.svg", kicker: "SALE DAY 5 · THE MATH", headline: "Takeout week: $89. Audited week: $31.", sub: "High-protein days built from your own supermarkets — portioned, priced and audited before you shop.", chip: "HIGH PROTEIN FOR $4–6/DAY", cta: "BUILD MY WEEK — FREE", urgency: "Free assessment · no card needed" }, TAG);
poster({ file: "sales-day6-niche.svg", kicker: "SALE DAY 6 · YOUR RULES", headline: "Vegan. Keto. Picky. Audited.", sub: "Plant-protein anchors, keto bands, allergen locks — your constraints are the engine's job, not yours.", chip: "FREE · 24 QUESTIONS · PLAN IN ~60 SECONDS", cta: "START MY FREE ASSESSMENT", urgency: "Your loved dishes get locked into your week" }, TAG);
poster({ file: "sales-day7-lastcall.svg", kicker: "SALE DAY 7 · LAST CALL", kickerColor: GOLD, headline: "The founder window is closing.", sub: "When the counter fills, the $9.99 rate is gone. Locked-for-life means locked — this is the honest kind of urgency.", chip: "65% OFF ENDS WHEN THE COUNTER FILLS", cta: "CLAIM BEFORE IT'S GONE", urgency: "Live counter: platearchitect.com" }, TAG);

// ── OFFER banners (ad placements) ──────────────────────────────────────────
banner({ file: "offer-landscape-1200x628.svg", w: 1200, h: 628, kicker: "LAUNCH OFFER · 65% OFF", kickerColor: GOLD, headline: "Audited meals. Founder price.", sub: "$9.99/mo locked for life · cancel anytime · 27-gate audited plans from your local foods.", cta: "CLAIM 65% OFF", maxHead: 76, tag: TAG });
poster({ file: "offer-feed-1080x1350.svg", w: 1080, h: 1350, kicker: "FOUNDING MEMBER OFFER", kickerColor: GOLD, headline: "65% off. Locked for life.", sub: "The AI nutritionist that audits its own work — 27 gates, weather-aware, your country's foods.", chip: "$9.99/MO · WAS $29 · CANCEL ANYTIME", cta: "CLAIM YOUR FOUNDING SPOT", urgency: "414/500 monthly spots taken — live counter on site" }, TAG);
poster({ file: "offer-story-1080x1920.svg", w: 1080, h: 1920, kicker: "FOUNDING MEMBER OFFER", kickerColor: GOLD, headline: "65% off. Locked for life.", headlineSize: 110, sub: "The AI nutritionist that audits its own work — 27 gates, weather-aware, your country's foods.", chip: "$9.99/MO · WAS $29 · CANCEL ANYTIME", cta: "TAP TO CLAIM YOUR SPOT", urgency: "414/500 monthly spots taken — live counter on site" }, TAG);

// Platform banners (upload-exact sizes)
banner({ file: "fb-cover.svg", w: 1640, h: 624, kicker: "PLATE ARCHITECT", kickerColor: GOLD, headline: "Every plan survives 27 audits. Yours too.", sub: "The AI nutritionist — weather-aware, country-real foods, evidence-aligned macros.", cta: "PLATEARCHITECT.COM", maxHead: 84, tag: TAG });
banner({ file: "x-header.svg", w: 1500, h: 500, kicker: "PLATE ARCHITECT", kickerColor: GOLD, headline: "Audited. Not guessed.", sub: "27-gate-audited AI meal plans · weather-aware · foods you can actually buy.", cta: "PLATEARCHITECT.COM", maxHead: 96 });
banner({ file: "linkedin-banner.svg", w: 1584, h: 396, kicker: "PLATE ARCHITECT · BY GENIUZLAB", kickerColor: GOLD, headline: "The AI nutritionist that audits its own work.", sub: "27 gates · weather-aware · country-real foods", cta: "PLATEARCHITECT.COM", maxHead: 76 });
banner({ file: "youtube-banner.svg", w: 2560, h: 1440, safeW: 1546, safeH: 423, kicker: "PLATE ARCHITECT", kickerColor: GOLD, headline: "Audited. Not guessed.", sub: "27-gate AI meal plans · weather-aware · country-real foods", maxHead: 88 });

// Logo mark (profile pictures, favicons) + horizontal lockup
writeFileSync(join(OUT, "logo-mark.svg"),
`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="${PANEL}"/>
  <circle cx="256" cy="256" r="180" fill="none" stroke="${GOLD}" stroke-width="20"/>
  <circle cx="256" cy="256" r="140" fill="none" stroke="${GOLD}" stroke-opacity="0.35" stroke-width="6"/>
  <path d="M160 272 L236 348 L368 176" fill="none" stroke="${CYAN}" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`);
console.log("wrote logo-mark.svg");

writeFileSync(join(OUT, "logo-lockup.svg"),
`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400" viewBox="0 0 1600 400">
  <defs>
    <linearGradient id="goldText" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f7e08b"/><stop offset="45%" stop-color="${GOLD}"/><stop offset="100%" stop-color="${GOLD_L}"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="400" rx="48" fill="${PANEL}"/>
  <rect x="20" y="20" width="1560" height="360" rx="36" fill="none" stroke="${GOLD}" stroke-opacity="0.3" stroke-width="2"/>
  <g transform="translate(110,102) scale(0.76)">
    <circle cx="128" cy="128" r="112" fill="none" stroke="${GOLD}" stroke-width="14"/>
    <circle cx="128" cy="128" r="86" fill="none" stroke="${GOLD}" stroke-opacity="0.35" stroke-width="5"/>
    <path d="M66 140 L112 186 L196 82" fill="none" stroke="${CYAN}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="310" y="196" font-family=${JSON.stringify(FONT)} font-size="96" font-weight="800" fill="url(#goldText)" letter-spacing="6">PLATE ARCHITECT</text>
  <text x="314" y="266" font-family=${JSON.stringify(FONT)} font-size="34" font-weight="600" fill="${CYAN}" letter-spacing="14">AUDITED. NOT GUESSED.</text>
  <text x="314" y="322" font-family=${JSON.stringify(FONT)} font-size="26" fill="${PAPER}" opacity="0.55">platearchitect.com</text>
</svg>`);
console.log("wrote logo-lockup.svg");

// ── PNG export (sharp) — platform-exact, upload-ready ──────────────────────
const pngJobs = [
  ["logo-mark.svg", 512, 512, "logo-512.png"],
  ["logo-mark.svg", 1024, 1024, "logo-1024.png"],
  ["logo-lockup.svg", 1600, 400, "logo-lockup.png"],
  ["fb-cover.svg", 1640, 624, "fb-cover-1640x624.png"],
  ["x-header.svg", 1500, 500, "x-header-1500x500.png"],
  ["linkedin-banner.svg", 1584, 396, "linkedin-banner-1584x396.png"],
  ["youtube-banner.svg", 2560, 1440, "youtube-banner-2560x1440.png"],
  ["poster-01-launch.svg", 1080, 1080, "poster-01-launch-1080.png"],
  ["poster-02-27gates.svg", 1080, 1080, "poster-02-27gates-1080.png"],
  ["poster-03-weather.svg", 1080, 1080, "poster-03-weather-1080.png"],
  ["poster-04-founder-offer.svg", 1080, 1080, "poster-04-founder-offer-1080.png"],
  ["poster-05-local-foods.svg", 1080, 1080, "poster-05-local-foods-1080.png"],
  ["poster-06-rejection.svg", 1080, 1080, "poster-06-rejection-1080.png"],
  ["story-01-launch.svg", 1080, 1920, "story-01-launch-1080x1920.png"],
  // 7-day sales sprint — upload size + ultra-hi-res master (3x, print-grade)
  ["sales-day1-launch.svg", 1080, 1080, "sales-day1-launch-1080.png"],
  ["sales-day2-urgency.svg", 1080, 1080, "sales-day2-urgency-1080.png"],
  ["sales-day3-proof.svg", 1080, 1080, "sales-day3-proof-1080.png"],
  ["sales-day4-weather.svg", 1080, 1080, "sales-day4-weather-1080.png"],
  ["sales-day5-money.svg", 1080, 1080, "sales-day5-money-1080.png"],
  ["sales-day6-niche.svg", 1080, 1080, "sales-day6-niche-1080.png"],
  ["sales-day7-lastcall.svg", 1080, 1080, "sales-day7-lastcall-1080.png"],
  ["sales-day1-launch.svg", 3240, 3240, "sales-day1-launch-8K-3240.png"],
  ["sales-day2-urgency.svg", 3240, 3240, "sales-day2-urgency-8K-3240.png"],
  ["sales-day3-proof.svg", 3240, 3240, "sales-day3-proof-8K-3240.png"],
  ["sales-day4-weather.svg", 3240, 3240, "sales-day4-weather-8K-3240.png"],
  ["sales-day5-money.svg", 3240, 3240, "sales-day5-money-8K-3240.png"],
  ["sales-day6-niche.svg", 3240, 3240, "sales-day6-niche-8K-3240.png"],
  ["sales-day7-lastcall.svg", 3240, 3240, "sales-day7-lastcall-8K-3240.png"],
  // offer banners — upload + 2x masters
  ["offer-landscape-1200x628.svg", 1200, 628, "offer-landscape-1200x628.png"],
  ["offer-landscape-1200x628.svg", 2400, 1256, "offer-landscape-2400x1256-2X.png"],
  ["offer-feed-1080x1350.svg", 1080, 1350, "offer-feed-1080x1350.png"],
  ["offer-feed-1080x1350.svg", 2160, 2700, "offer-feed-2160x2700-2X.png"],
  ["offer-story-1080x1920.svg", 1080, 1920, "offer-story-1080x1920.png"],
  ["offer-story-1080x1920.svg", 2160, 3840, "offer-story-2160x3840-2X.png"],
];

try {
  const sharp = (await import("sharp")).default;
  for (const [svg, tw, th, out] of pngJobs) {
    const svgW = Number(readFileSync(join(OUT, svg), "utf8").match(/width="(\d+)"/)[1]);
    const density = Math.max(72, Math.round((72 * tw) / svgW));
    await sharp(join(OUT, svg), { density }).resize(tw, th).png({ compressionLevel: 9 }).toFile(join(OUT, out));
    console.log("png", out);
  }
} catch (e) {
  console.log("PNG export skipped (sharp unavailable):", e.message);
}

// Gallery page (SVG + PNG)
const files = ["logo-512.png","logo-1024.png","logo-lockup.png","fb-cover-1640x624.png","x-header-1500x500.png","linkedin-banner-1584x396.png","youtube-banner-2560x1440.png","poster-01-launch-1080.png","poster-02-27gates-1080.png","poster-03-weather-1080.png","poster-04-founder-offer-1080.png","poster-05-local-foods-1080.png","poster-06-rejection-1080.png","story-01-launch-1080x1920.png","sales-day1-launch-1080.png","sales-day2-urgency-1080.png","sales-day3-proof-1080.png","sales-day4-weather-1080.png","sales-day5-money-1080.png","sales-day6-niche-1080.png","sales-day7-lastcall-1080.png","offer-landscape-1200x628.png","offer-feed-1080x1350.png","offer-story-1080x1920.png"];
writeFileSync(join(OUT, "gallery.html"),
`<!doctype html><html><head><meta charset="utf-8"><title>Plate Architect — Logo, Banners, Sales Posters</title>
<style>body{background:#050507;color:#f5f5f7;font-family:'Space Grotesk',Segoe UI,Arial,sans-serif;padding:40px}
h1{color:#d4af37}h2{color:#00e5ff;margin-top:36px}p{opacity:.7;max-width:760px}
img{max-width:460px;border-radius:12px;border:1px solid #d4af3744;margin:10px 10px 0 0;vertical-align:top;background:#0c0d10}
code{color:#f5c84c}</style></head>
<body><h1>Plate Architect — Brand & Sales Assets</h1>
<p>Upload-ready PNGs. 7-day sales posters also exported at 3240×3240 (8K-class masters, <code>*-8K-3240.png</code>); offer banners at 2× masters. Rebuild: <code>node marketing/posters/generate.mjs</code>.</p>
<h2>Logo (profile pictures)</h2><div>${files.slice(0,3).map(f=>`<figure style="display:inline-block"><img src="${f}"><figcaption>${f}</figcaption></figure>`).join("")}</div>
<h2>Banners (platform-exact)</h2><div>${files.slice(3,7).map(f=>`<figure style="display:inline-block"><img src="${f}"><figcaption>${f}</figcaption></figure>`).join("")}</div>
<h2>Campaign posters</h2><div>${files.slice(7,14).map(f=>`<figure style="display:inline-block"><img src="${f}"><figcaption>${f}</figcaption></figure>`).join("")}</div>
<h2>7-Day Sales Sprint posters (upload 1080 · masters 3240)</h2><div>${files.slice(14,21).map(f=>`<figure style="display:inline-block"><img src="${f}"><figcaption>${f}</figcaption></figure>`).join("")}</div>
<h2>Offer banners (ad placements)</h2><div>${files.slice(21).map(f=>`<figure style="display:inline-block"><img src="${f}"><figcaption>${f}</figcaption></figure>`).join("")}</div>
</body></html>`);
console.log("wrote gallery.html — done.");
