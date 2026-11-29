// PLATE ARCHITECT — SRI LANKA (Sinhala) campaign poster generator
// Run: node marketing/posters/generate-sl.mjs
// Real SL data (from live /lk paywall): රු1,490/මාසය (was රු4,490, 67% off),
// lifetime රු29,900 (7/100 left), monthly 86/500 spots left,
// Sampath Bank transfer + WhatsApp +94 72 956 7777, URL platearchitect.com/lk
// ⚠️ Counters move — re-check live numbers before publishing and update here.
import { writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));
const INK = "#050507", GOLD = "#d4af37", GOLD_L = "#f5c84c", CYAN = "#00e5ff", PAPER = "#f5f5f7";
const FONT_SI = "'Nirmala UI','Iskoola Pota','Segoe UI',sans-serif"; // Sinhala-capable Windows fonts
const FONT_EN = "'Space Grotesk','Segoe UI',Arial,sans-serif";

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
  <text x="130" y="${h - 82}" font-family=${JSON.stringify(FONT_EN)} font-size="30" font-weight="700" fill="${PAPER}" letter-spacing="4">PLATE ARCHITECT</text>
  <text x="${w - 64}" y="${h - 82}" text-anchor="end" font-family=${JSON.stringify(FONT_EN)} font-size="30" fill="${GOLD}" font-weight="600">platearchitect.com/lk</text>
  <text x="64" y="${h - 44}" font-family=${JSON.stringify(FONT_SI)} font-size="20" fill="${PAPER}" opacity="0.5">${tag}</text>`;

const wrap = (text, max) => {
  const words = text.split(" "); const lines = []; let cur = "";
  for (const wd of words) {
    if ((cur + " " + wd).trim().length > max) { lines.push(cur.trim()); cur = wd; } else cur += " " + wd;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
};

function poster({ file, w = 1080, h = 1080, kicker, kickerColor = CYAN, headline, sub, chip, cta, urgency }, tag) {
  const font = FONT_SI;
  const wrapMax = Math.round(w / 62);
  const headLines = wrap(headline, wrapMax);
  const subLines = sub ? wrap(sub, Math.round(wrapMax * 2.2)) : [];
  const TOP_MIN = 170;
  const avail = h - TOP_MIN - 230;
  const LH = 20; // extra leading for Sinhala combining marks
  let hs = [92, 84, 76, 70, 64, 56].find(
    (s) => headLines.length * (s + LH) + subLines.length * 52 + (chip ? 96 : 0) + (urgency ? 44 : 0) + (cta ? 118 : 0) <= avail
  ) ?? 56;
  // vertically center the content block on tall canvases
  const stack = headLines.length * (hs + LH) + 44 + subLines.length * 52
    + (chip ? 40 + 58 : 0) + (cta ? 34 + 84 + (urgency ? 40 : 0) : 0);
  const TOP = Math.max(170, Math.round((h - stack - 200) / 2));
  let y = TOP;

  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`];
  parts.push(bg(w, h));
  parts.push(`<text x="64" y="${TOP - 50}" font-family=${JSON.stringify(font)} font-size="28" font-weight="700" fill="${kickerColor}" letter-spacing="3">${kicker}</text>`);
  headLines.forEach((ln) => { y += hs + LH; parts.push(`<text x="64" y="${y}" font-family=${JSON.stringify(font)} font-size="${hs}" font-weight="800" fill="url(#goldText)">${ln}</text>`); });
  y += 44;
  subLines.forEach((ln) => { y += 52; parts.push(`<text x="64" y="${y}" font-family=${JSON.stringify(font)} font-size="34" fill="${PAPER}" opacity="0.88">${ln}</text>`); });
  if (chip) {
    y += 40;
    const cw = 60 + chip.length * 17, chh = 58;
    parts.push(`<rect x="64" y="${y}" width="${Math.min(cw, w - 128)}" height="${chh}" rx="${chh / 2}" fill="none" stroke="${GOLD}" stroke-width="2.5"/>
    <text x="${64 + Math.min(cw, w - 128) / 2}" y="${y + chh / 2 + 10}" text-anchor="middle" font-family=${JSON.stringify(font)} font-size="25" font-weight="700" fill="${GOLD_L}">${chip}</text>`);
    y += chh;
  }
  if (cta) {
    const cw = Math.min(w - 128, 130 + cta.length * 17);
    const cy = Math.min(y + 34, h - 170 - 84);
    parts.push(`<rect x="64" y="${cy}" width="${cw}" height="84" rx="42" fill="url(#goldText)"/>
    <text x="${64 + cw / 2}" y="${cy + 54}" text-anchor="middle" font-family=${JSON.stringify(font)} font-size="30" font-weight="800" fill="${INK}">${cta}</text>`);
    if (urgency) parts.push(`<text x="64" y="${cy + 84 + 40}" font-family=${JSON.stringify(font)} font-size="24" font-weight="600" fill="${CYAN}">${urgency}</text>`);
  } else if (urgency) {
    parts.push(`<text x="64" y="${Math.min(y + 40, h - 130)}" font-family=${JSON.stringify(font)} font-size="24" font-weight="600" fill="${CYAN}">${urgency}</text>`);
  }
  parts.push(footer(w, h, tag));
  parts.push(`</svg>`);
  writeFileSync(join(OUT, file), parts.join("\n"));
  console.log("wrote", file);
}

const TAG = "මෙය සාමාන්‍ය සෞඛ්‍ය තොරතුරු පමණි — වෛද්‍ය උපදෙස් නොවේ.";

// ── 7-day SL sales posters (Sinhala, LKR, real counters) ──────────────────
poster({ file: "sl-day1.svg", kicker: "විකිණීම් දිනය 1 · දියත් කිරීම", kickerColor: GOLD, headline: "ආරම්භක මිල දැන් ක්‍රියාත්මකයි.", sub: "ඔබේ රටේ වෙළඳපොළවල ඇති ආහාරවලින් සකස් වූ, කාලගුණය අනුව වෙනස් වන, පරීක්ෂණ 27කින් සත්‍යාපිත දින 7ක ආහාර සැලැස්මක්.", chip: "රු1,490/මාසය · රු4,490 වෙනුවට · 67% වට්ටම", cta: "ඔබේ ස්ථානය වෙන් කරගන්න", urgency: "ඉතිරිව ඇත්තේ ස්ථාන 86ක් පමණි — සජීවී ගණන platearchitect.com/lk" }, TAG);

poster({ file: "sl-day2.svg", kicker: "විකිණීම් දිනය 2 · 67% වට්ටම", headline: "ආරම්භක ස්ථාන ඉක්මනින් අවසන් වේ.", sub: "රු1,490 මිල මෙම කණ්ඩායමට පමණයි. ස්ථාන 500ක් පිරුණාම එය නැවත කිසිදා නොලැබේ.", chip: "රු4,490 → රු1,490 · 67% වට්ටම", cta: "මගේ මිල අගුලා ගන්න", urgency: "ඉතිරි 86 · platearchitect.com/lk" }, TAG);

poster({ file: "sl-day3.svg", kicker: "විකිණීම් දිනය 3 · සාක්ෂි", headline: "පරීක්ෂණ 27න් 22ක් සමත් — ඔබ දැකීමට පෙර.", sub: "කැලරි, මැක්‍රෝ, පෝෂක මට්ටම් — අපේම AI කෙටුම්පත්වලින් 41%ක් අධික්ෂණ එන්ජිම ප්‍රතික්ෂේප කරයි. ඔබට ලැබෙන්නේ සමත් ඒවා පමණයි.", chip: "පරීක්ෂා කළ සැලසුම්. අනුමාන නොවේ.", cta: "ඔබේ පරීක්ෂිත සැලැස්ම ගන්න", urgency: "නොමිලේ ඇගයීම · තත්පර ~60කින් සැලැස්ම" }, TAG);

poster({ file: "sl-day4.svg", kicker: "විකිණීම් දිනය 4 · සජීවී කාලගුණ සම්බන්ධතාව", headline: "කොළඹ 27°C. ඔබේ රෑ කෑම දැන සිටියා.", sub: "උණුසුම් දවස්වලට සිසිල් කෑම. සීතල දවස්වලට රසැති උණු කෑම. මැක්‍රෝ එකමයි — පිසීම කාලගුණයට ගැලපේ.", chip: "සජීවී කාලගුණයට ගැලපෙන එකම සැලැස්ම", cta: "කාලගුණ සැලැස්ම උත්සාහ කරන්න", urgency: "සෑම නගරයකටම · සෑම දිනකම" }, TAG);

poster({ file: "sl-day5.svg", kicker: "විකිණීම් දිනය 5 · ගණනය", headline: "පිටත කෑම: රු8,000+. සැලැස්ම: රු2,450 සිට.", sub: "ඉහළ ප්‍රෝටීන් දින — බිත්තර, පරිප්පු, කුකුල් මස් වගේ ඔබේම කෑම වෙළඳසැලෙන් මිලදී ගත හැකි ආහාරවලින්.", chip: "දිනකට රු350 සිට · ඉහළ ප්‍රෝටීන්", cta: "නොමිලේ මගේ සැලැස්ම හදන්න", urgency: "කාඩ්පතක් අවශ්‍ය නැත — බැංකු හුවමාරුව ඇත" }, TAG);

poster({ file: "sl-day6.svg", kicker: "විකිණීම් දිනය 6 · ඔබේ රීති", headline: "වීගන්. කීටෝ. ඔබේ කැමති කෑම. සියල්ල පරීක්ෂිත.", sub: "පරිප්පු, කඩල, සෝයා — ශාක ප්‍රෝටීන් ඇතුළත්. කිරිබත්, අම්බුල් තියල් වගේ කැමති කෑම සතියේ අගුලා ගන්න.", chip: "නොමිලේ · ප්‍රශ්න 24යි · තත්පර ~60", cta: "නොමිලේ අරඹන්න", urgency: "ඔබේ කැමති කෑම සතියට එකතු වේ" }, TAG);

poster({ file: "sl-day7.svg", kicker: "විකිණීම් දිනය 7 · අවසන් අවස්ථාව", kickerColor: GOLD, headline: "ආරම්භක කවුළුව වසා යයි.", sub: "ස්ථාන පිරුණාම රු1,490 මිල අතුරුදහන් වේ. ජීවිතාන්තයට අගුලුලා ගන්නේ ඇත්තටම — මෙතන බොරු හදිසියක් නැත.", chip: "67% වට්ටම අවසන් වන්නේ ස්ථාන පිරුණු විට", cta: "දැන් වෙන් කරගන්න", urgency: "ඉතිරි 86 · ජීවිතාන්තයට 7ක් · platearchitect.com/lk" }, TAG);

poster({ file: "sl-pay-bank.svg", kicker: "ගෙවීම · බැංකු හුවමාරුව", headline: "කාඩ්පතක් නැත? ප්‍රශ්නයක් නැත.", sub: "බැංකු මුදල් හුවමාරුවෙන් ගෙවා, slip එක WhatsApp කරන්න — ප්‍රවේශය වහාම ලබා දෙනු ලැබේ.", chip: "Sampath Bank · Geniuzlab · A/C 111714004889", cta: "WhatsApp +94 72 956 7777", urgency: "Ref: ඔබේ ඊමේල් ලිපිනය සඳහන් කරන්න" }, TAG);

// ── Offer banners (SL placements) ──────────────────────────────────────────
poster({ file: "sl-offer-feed.svg", w: 1080, h: 1350, kicker: "ආරම්භක සාමාජික අවස්ථාව", kickerColor: GOLD, headline: "67% වට්ටම. ජීවිතාන්තයට අගුලුලා.", sub: "පරීක්ෂණ 27කින් සත්‍යාපිත, කාලගුණය දන්නා AI පෝෂණ සැලැස්ම — ඔබේ රටේ කෑමවලින්.", chip: "රු1,490/මාසය · රු4,490 වෙනුවට · ඕනෑම වෙලාවක අවලංගු කළ හැක", cta: "ඔබේ ස්ථානය වෙන් කරගන්න", urgency: "ස්ථාන 500න් 414ක් වෙන්වී ඇත — සජීවී ගණන site එකේ" }, TAG);

poster({ file: "sl-offer-story.svg", w: 1080, h: 1920, kicker: "ආරම්භක සාමාජික අවස්ථාව", kickerColor: GOLD, headline: "67% වට්ටම. ජීවිතාන්තයට අගුලුලා.", sub: "පරීක්ෂණ 27කින් සත්‍යාපිත, කාලගුණය දන්නා AI පෝෂණ සැලැස්ම — ඔබේ රටේ කෑමවලින්.", chip: "රු1,490/මාසය · රු4,490 වෙනුවට", cta: "දැන් වෙන් කරගන්න", urgency: "ඉතිරි 86 · WhatsApp +94 72 956 7777" }, TAG);

// PNG export — upload size + 8K-class masters (3x)
const pngJobs = [
  ["sl-day1.svg", 1080, 1080, "sl-day1-launch-1080.png"],
  ["sl-day2.svg", 1080, 1080, "sl-day2-urgency-1080.png"],
  ["sl-day3.svg", 1080, 1080, "sl-day3-proof-1080.png"],
  ["sl-day4.svg", 1080, 1080, "sl-day4-weather-1080.png"],
  ["sl-day5.svg", 1080, 1080, "sl-day5-money-1080.png"],
  ["sl-day6.svg", 1080, 1080, "sl-day6-niche-1080.png"],
  ["sl-day7.svg", 1080, 1080, "sl-day7-lastcall-1080.png"],
  ["sl-pay-bank.svg", 1080, 1080, "sl-pay-bank-1080.png"],
  ["sl-offer-feed.svg", 1080, 1350, "sl-offer-feed-1080x1350.png"],
  ["sl-offer-story.svg", 1080, 1920, "sl-offer-story-1080x1920.png"],
  ["sl-day1.svg", 3240, 3240, "sl-day1-launch-8K-3240.png"],
  ["sl-day2.svg", 3240, 3240, "sl-day2-urgency-8K-3240.png"],
  ["sl-day3.svg", 3240, 3240, "sl-day3-proof-8K-3240.png"],
  ["sl-day4.svg", 3240, 3240, "sl-day4-weather-8K-3240.png"],
  ["sl-day5.svg", 3240, 3240, "sl-day5-money-8K-3240.png"],
  ["sl-day6.svg", 3240, 3240, "sl-day6-niche-8K-3240.png"],
  ["sl-day7.svg", 3240, 3240, "sl-day7-lastcall-8K-3240.png"],
  ["sl-pay-bank.svg", 3240, 3240, "sl-pay-bank-8K-3240.png"],
  ["sl-offer-feed.svg", 2160, 2700, "sl-offer-feed-2160x2700-2X.png"],
  ["sl-offer-story.svg", 2160, 3840, "sl-offer-story-2160x3840-2X.png"],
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
  console.log("PNG export skipped:", e.message);
}

writeFileSync(join(OUT, "gallery-sl.html"),
`<!doctype html><html><head><meta charset="utf-8"><title>Plate Architect — සිංහල දැන්වීම් පුවරු</title>
<style>body{background:#050507;color:#f5f5f7;font-family:'Nirmala UI',sans-serif;padding:40px}
h1{color:#d4af37}p{opacity:.7;max-width:760px}
img{max-width:460px;border-radius:12px;border:1px solid #d4af3744;margin:10px}
</style></head>
<body><h1>Plate Architect — ශ්‍රී ලංකා පුවරු (සිංහල)</h1>
<p>නිවැරදි දත්ත: රු1,490/මාසය (රු4,490 වෙනුවට, 67%) · ජීවිතාන්තයට රු29,900 · ඉතිරි ස්ථාන 86/500 · WhatsApp +94 72 956 7777. පළ කිරීමට පෙර සජීවී ගණන නැවත පරීක්ෂා කරන්න. 8K masters: <code>*-8K-3240.png</code>.</p>
<div>${pngJobs.filter((j) => !j[3].includes("2X") && !j[3].includes("8K")).map(([,, , f]) => `<figure style="display:inline-block"><img src="${f}"><figcaption>${f}</figcaption></figure>`).join("")}</div>
</body></html>`);
console.log("wrote gallery-sl.html — done.");
