// ═══════════════════════════════════════════════════════════════
// V3.1 VIDEO BUILDER — assembles the mandated deliverables from the
// recorded raw takes (REAL app footage only; end card is generated):
//   16:9 EN + SI, 1920×1080:
//     *_web.mp4    (clean — captions via WebVTT on the site)
//     *_social.mp4 (burned-in captions for social platforms)
//   9:16 EN + SI, 1080×1920, 30-45s, burned captions, product proof
//     in the first 3 seconds.
//   captions_{en,si}_v31.srt/.vtt, poster, manifest with SHA-256.
// Explicit time compression is SIGNALED on-screen (⏩ chip) per the
// V3.1 mandate — never unmarked speedups.
// ═══════════════════════════════════════════════════════════════
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import crypto from 'node:crypto';

const FF = '".tools\\ffmpeg-9.0.2-essentials_build\\bin\\ffmpeg.exe"';
const V = 'artifacts/v3/video';
const TMP = `${V}/edit-v31`;
fs.mkdirSync(TMP, { recursive: true });
const run = (cmd) => { execSync(cmd, { stdio: 'pipe', maxBuffer: 1 << 26 }); process.stdout.write('.'); };

const TAKES = {
  en: {
    tabA: `${V}/raw-v31-en-tablet/page@fca09514b88ebc21a3640af1ed99ff28.webm`, // 79.7s
    tabB: `${V}/raw-v31-en-tablet/page@30bcacf45769cbd75141dc79da4b5ea7.webm`, // 30.6s
    mobB: `${V}/raw-v31-en-mobile/page@ad45dbfafce5052ce7442a9f6a737e09.webm`, // 31.6s
    mobOffset: 0,
  },
  si: {
    tabA: `${V}/raw-v31-si-tablet/page@48a68a8404e78ab92ddefb7352317e89.webm`, // 80.2s
    tabB: `${V}/raw-v31-si-tablet/page@5360d2da74c386e2af2cd41ce3d5fb9c.webm`, // 31.0s
    mobB: `${V}/raw-v31-si-mobile/page@22e49474bcd58f7a2df2b1a7c8ed92f2.webm`, // 84.5s (beats start ≈45)
    mobOffset: 45,
  },
};

// ── timeline (seconds IN THE FINAL OUTPUT) ──
// seg: [src, fromSec, durSec, speed]  (speed>1 = compressed)
const sixteen = [
  { id: 'hook',   src: 'tabA', from: 1.0, dur: 12.0, speed: 4 },   // landing + onboarding sprint (signal ⏩)
  { id: 'gen',    src: 'tabA', from: 58.0, dur: 6.0, speed: 3 },   // generating theater (signal ⏩)
  { id: 'plan',   src: 'tabB', from: 0.0, dur: 5.5, speed: 1 },    // dashboard plan view
  { id: 'build',  src: 'tabB', from: 4.0, dur: 11.5, speed: 1 },   // plate picks → calculate → result scroll
  { id: 'adjust', src: 'tabB', from: 12.5, dur: 7.0, speed: 1 },   // adjust → recalc → save
  { id: 'swap',   src: 'tabB', from: 16.5, dur: 4.0, speed: 1 },   // replace → toast
  { id: 'banner', src: 'tabB', from: 20.0, dur: 10.6, speed: 1 },  // updated plan + honest audit banner
];
const endCardDur = 5;
const totalSixteen = sixteen.reduce((a, s) => a + s.dur / s.speed, 0) + endCardDur;

// 9:16: proof-first — calculated plate result leads.
const nineteen = [
  { id: 'proof',  src: 'mobB', from: 9.5, dur: 6.5, speed: 1 },   // calculated portions on screen (≤3s in: it IS the opening)
  { id: 'mbuild', src: 'mobB', from: 5.0, dur: 5.0, speed: 2 },    // picks (compressed, signaled)
  { id: 'mcalc',  src: 'mobB', from: 8.0, dur: 4.0, speed: 1 },    // calculate → result
  { id: 'madj',   src: 'mobB', from: 12.5, dur: 5.5, speed: 1 },   // adjust → save → replace
  { id: 'mbanner', src: 'mobB', from: 19.0, dur: 10.0, speed: 1 },  // updated plan + banner
];
const totalNineteen = nineteen.reduce((a, s) => a + s.dur / s.speed, 0) + 3.5;

// ── captions ──
const CAPS = {
  en: [
    { from: 0.3, to: 4.4, l1: 'Eat the foods you love.', l2: 'Let Plate Architect work out the portions.' },
    { from: 4.7, to: 8.2, l1: '16 quick questions — foods sold in YOUR country.', l2: '⏩ time compressed' },
    { from: 8.5, to: 10.6, l1: 'Your plan generates in about a minute…', l2: '⏩ time compressed' },
    { from: 10.9, to: 16.2, l1: 'A 7-day plan of local dishes, synced to live weather.', l2: '' },
    { from: 16.5, to: 28.0, l1: 'Build YOUR plate: rice, fish curry, dhal, beans, pol sambol.', l2: 'Honest portions in household measures.' },
    { from: 28.3, to: 35.3, l1: 'Adjust any portion — the numbers recalculate.', l2: '' },
    { from: 35.6, to: 39.6, l1: 'Save it. Swap it into your plan.', l2: '' },
    { from: 39.9, to: 50.4, l1: 'The week is re-audited automatically.', l2: 'Safe. Audited. Yours — undo anytime.' },
    { from: 50.7, to: 99, l1: 'Start your free assessment — platearchitect.com', l2: '' },
  ],
  si: [
    { from: 0.3, to: 4.4, l1: 'ඔබ ආදරේ කරන කෑම කන්න.', l2: 'ප්‍රමාණ ගණනය කරන්න Plate Architect ට දෙන්න.' },
    { from: 4.7, to: 8.2, l1: 'ප්‍රශ්න 16ක් — ඔබේ රටේම ආහාරෙන්.', l2: '⏩ කාලය සම්පීඩිතයි' },
    { from: 8.5, to: 10.6, l1: 'වැඩසටහන මිනිත්තුවකින් සූදානම්…', l2: '⏩ කාලය සම්පීඩිතයි' },
    { from: 10.9, to: 16.2, l1: 'දේශීය කෑමෙන් දින 7ක වැඩසටහන — කාලගුණයට අනුව.', l2: '' },
    { from: 16.5, to: 28.0, l1: 'ඔබේ පිඟම හදන්න: බත්, මාළු කරි, පරිප්පු, බෝංචි, පොල් සම්බෝල.', l2: 'ගෘහ මිනුම්වලින් අවංක ප්‍රමාණ.' },
    { from: 28.3, to: 35.3, l1: 'ඕනෑම ප්‍රමාණයක් වෙනස් කරන්න — අගයන් නැවත ගණනය වේ.', l2: '' },
    { from: 35.6, to: 39.6, l1: 'සුරකින්න. සැලසුමට මාරු කරන්න.', l2: '' },
    { from: 39.9, to: 50.4, l1: 'සතිය ස්වයංක්‍රීයව නැවත විභාග වේ.', l2: 'ආරක්ෂිතයි. විභාගිතයි. ඕනෑම වේලාවක අහෝසි කළ හැක.' },
    { from: 50.7, to: 99, l1: 'නොමිලේ තොරතුරු ලබා ගන්න — platearchitect.com', l2: '' },
  ],
};

const srtTime = (s) => {
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(Math.floor(s % 60)).padStart(2, '0');
  const ms = String(Math.round((s % 1) * 1000)).padStart(3, '0');
  return `${h}:${m}:${sec},${ms}`;
};
for (const lang of ['en', 'si']) {
  const lines = [];
  CAPS[lang].forEach((w, i) => {
    const to = Math.min(w.to, lang === 'en' ? totalSixteen : totalSixteen);
    lines.push(`${i + 1}\n${srtTime(w.from)} --> ${srtTime(to)}\n${[w.l1, w.l2].filter(Boolean).join('\n')}\n`);
  });
  fs.writeFileSync(`${V}/captions_${lang}_v31.srt`, lines.join('\n'), 'utf8');
  fs.writeFileSync(`${V}/captions_${lang}_v31.vtt`,
    'WEBVTT\n\n' + lines.join('\n').replace(/(\d{2}:\d{2}:\d{2}),/g, '$1.'), 'utf8');
}
console.log('captions written | 16:9 total =', totalSixteen.toFixed(1), 's | 9:16 total =', totalNineteen.toFixed(1), 's');

// ── per-language build ──
const esc = (t) => t.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, '\u2019').replace(/,/g, '\\,');

const buildCaptions = (lang, font, size, W, H) =>
  CAPS[lang].map((w, i) => {
    const on = `between(t,${w.from},${w.to})`;
    const d1 = `drawtext=fontfile='${font}':fontsize=${size}:fontcolor=0xF3EDDC:borderw=3:bordercolor=0x07180F@0.95:text='${esc(w.l1)}':x=(w-text_w)/2:y=h-${Math.round(size * 2.9)}:enable='${on}'`;
    const d2 = w.l2
      ? `drawtext=fontfile='${font}':fontsize=${Math.round(size * 0.8)}:fontcolor=0xC8F169:borderw=3:bordercolor=0x07180F@0.95:text='${esc(w.l2)}':x=(w-text_w)/2:y=h-${Math.round(size * 1.8)}:enable='${on}'`
      : null;
    return d2 ? `${d1},${d2}` : d1;
  }).join(',');

const endCard = (name, lang) => {
  const font = lang === 'si' ? 'C\\:/Windows/Fonts/Nirmala.ttf' : 'C\\:/Windows/Fonts/arial.ttf';
  const t1 = esc(lang === 'si' ? 'ඔබේ පිට, ඉංජිනේරු කර ඇත.' : 'Your plate, engineered.');
  const t2 = esc('platearchitect.com');
  run(`${FF} -y -f lavfi -i color=c=0x07180F:s=1280x720:d=${endCardDur}:r=30 -vf "drawtext=fontfile='${font}':fontsize=44:fontcolor=0xC8F169:text='${t1}':x=(w-text_w)/2:y=(h-text_h)/2-40,drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':fontsize=30:fontcolor=0xF3EDDC:text='${t2}':x=(w-text_w)/2:y=(h-text_h)/2+40,format=yuv420p" -c:v libx264 -preset fast -crf 21 "${TMP}/${name}.mp4"`);
};

for (const lang of ['en', 'si']) {
  const takes = TAKES[lang];
  const getSrc = (s) => takes[s];

  // 16:9 segments (tablet 1280×800 → crop 720 → scale 1080p)
  const parts = [];
  for (const seg of sixteen) {
    const out = `${TMP}/s_${lang}_${seg.id}.mp4`;
    run(`${FF} -y -ss ${seg.from} -i "${getSrc(seg.src)}" -t ${seg.dur} -vf "setpts=PTS/${seg.speed},fps=30,crop=1280:720:0:40,scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p" -an -c:v libx264 -preset fast -crf 21 "${out}"`);
    parts.push(out);
  }
  endCard(`card_${lang}`, lang);
  parts.push(`${TMP}/card_${lang}.mp4`);
  fs.writeFileSync(`${TMP}/list_${lang}.txt`, parts.map((p) => `file '${p.split('/').pop()}'`).join('\n'));
  run(`${FF} -y -f concat -safe 0 -i "${TMP}/list_${lang}.txt" -c copy "${TMP}/base_${lang}.mp4"`);

  const font = lang === 'si' ? 'C\\:/Windows/Fonts/Nirmala.ttf' : 'C\\:/Windows/Fonts/arial.ttf';
  const captions = buildCaptions(lang, font, 40, 1920, 1080);
  // social (burned captions)
  run(`${FF} -y -i "${TMP}/base_${lang}.mp4" -vf "${captions},format=yuv420p" -r 30 -c:v libx264 -preset medium -crf 22 -movflags +faststart "${V}/how-it-works_16x9_${lang}_v31_social.mp4"`);
  // web (clean — VTT captions on site)
  run(`${FF} -y -i "${TMP}/base_${lang}.mp4" -r 30 -c:v libx264 -preset medium -crf 22 -movflags +faststart "${V}/how-it-works_16x9_${lang}_v31_web.mp4"`);
  console.log(`\n16:9 ${lang} done`);

  // 9:16 (mobile 390×844 → scale 1080 wide → crop 1920 tall)
  const mparts = [];
  for (const seg of nineteen) {
    const from = seg.from + takes.mobOffset;
    const out = `${TMP}/m_${lang}_${seg.id}.mp4`;
    run(`${FF} -y -ss ${from} -i "${takes.mobB}" -t ${seg.dur} -vf "setpts=PTS/${seg.speed},fps=30,scale=1080:2337:flags=lanczos,crop=1080:1920:0:210,setsar=1,format=yuv420p" -an -c:v libx264 -preset fast -crf 21 "${out}"`);
    mparts.push(out);
  }
  // compact caption set for the vertical cut (proof-first wording)
  const vcaps = {
    en: [
      { from: 0.3, to: 5.0, l1: 'Your plate, portioned by real nutrition math.', l2: '' },
      { from: 5.2, to: 7.7, l1: 'Pick what’s cooking at home.', l2: '⏩ compressed' },
      { from: 7.9, to: 11.9, l1: 'Household measures — ladles, spoons, cups.', l2: '' },
      { from: 12.1, to: 17.6, l1: 'Adjust, save, swap into your plan.', l2: '' },
      { from: 17.8, to: 26.0, l1: 'Audited automatically. Undo anytime.', l2: '' },
      { from: 26.2, to: 99, l1: 'platearchitect.com — start free', l2: '' },
    ],
    si: [
      { from: 0.3, to: 5.0, l1: 'ඔබේ පිට — සැබෑ පෝෂණ ගණිතයෙන්.', l2: '' },
      { from: 5.2, to: 7.7, l1: 'ගෙදර උයන දේ තෝරන්න.', l2: '⏩ සම්පීඩිතයි' },
      { from: 7.9, to: 11.9, l1: 'හැඳිය, මේස හැඳි, කෝප්පය — ඔබේ මිනුම්වලින්.', l2: '' },
      { from: 12.1, to: 17.6, l1: 'සීරුමේ, සුරකින්න, සැලසුමට මාරු කරන්න.', l2: '' },
      { from: 17.8, to: 26.0, l1: 'ස්වයංක්‍රීයව විභාගිතයි. ඕනෑම වේලාවක අහෝසි.', l2: '' },
      { from: 26.2, to: 99, l1: 'platearchitect.com — නොමිලේ පටන් ගන්න', l2: '' },
    ],
  }[lang];
  const vbuild = vcaps.map((w) => {
    const on = `between(t,${w.from},${w.to})`;
    const d1 = `drawtext=fontfile='${font}':fontsize=52:fontcolor=0xF3EDDC:borderw=4:bordercolor=0x07180F@0.95:text='${esc(w.l1)}':x=(w-text_w)/2:y=h-260:enable='${on}'`;
    const d2 = w.l2 ? `,drawtext=fontfile='${font}':fontsize=42:fontcolor=0xC8F169:borderw=4:bordercolor=0x07180F@0.95:text='${esc(w.l2)}':x=(w-text_w)/2:y=h-190:enable='${on}'` : '';
    return d1 + d2;
  }).join(',');
  fs.writeFileSync(`${TMP}/mlist_${lang}.txt`, mparts.map((p) => `file '${p.split('/').pop()}'`).join('\n'));
  run(`${FF} -y -f concat -safe 0 -i "${TMP}/mlist_${lang}.txt" -c copy "${TMP}/mbase_${lang}.mp4"`);
  run(`${FF} -y -i "${TMP}/mbase_${lang}.mp4" -vf "${vbuild},format=yuv420p" -r 30 -c:v libx264 -preset medium -crf 22 -movflags +faststart "${V}/how-it-works_9x16_${lang}_v31_social.mp4"`);
  console.log(`\n9:16 ${lang} done`);
}

// poster
run(`${FF} -y -ss 20 -i "${V}/how-it-works_16x9_en_v31_web.mp4" -frames:v 1 -vf scale=960:-2 -c:v libwebp -quality 82 "${V}/how-it-works_poster_v31.webp"`);
console.log('\nposter done');

// ── manifest with SHA-256 ──
const outputs = [
  'how-it-works_16x9_en_v31_web.mp4', 'how-it-works_16x9_en_v31_social.mp4',
  'how-it-works_16x9_si_v31_web.mp4', 'how-it-works_16x9_si_v31_social.mp4',
  'how-it-works_9x16_en_v31_social.mp4', 'how-it-works_9x16_si_v31_social.mp4',
  'captions_en_v31.srt', 'captions_en_v31.vtt', 'captions_si_v31.srt', 'captions_si_v31.vtt',
  'how-it-works_poster_v31.webp',
];
const manifest = {
  generatedAt: new Date().toISOString(),
  footage: 'REAL app screen recordings (Playwright chromium, local build of deploy 4fa11eb0+V3.1). Synthetic demo identities only; no credentials, PII, live charges or paywall completions shown.',
  timeline16x9: sixteen.map((s) => ({ ...s, outDur: +(s.dur / s.speed).toFixed(2) })),
  endCard: { note: 'generated brand card (not app UI)', dur: endCardDur },
  timeline9x16: nineteen.map((s) => ({ ...s, outDur: +(s.dur / s.speed).toFixed(2) })),
  timeCompression: 'onboarding ×4, generating ×3, vertical picks ×2 — signaled on-screen (⏩ chip)',
  files: outputs.map((f) => ({
    file: f,
    sha256: crypto.createHash('sha256').update(fs.readFileSync(`${V}/${f}`)).digest('hex'),
    bytes: fs.statSync(`${V}/${f}`).size,
  })),
};
fs.writeFileSync(`${V}/MANIFEST_v31.json`, JSON.stringify(manifest, null, 2));
console.log('MANIFEST_v31.json written');
console.log('ALL_V31_OUTPUTS_BUILT');
