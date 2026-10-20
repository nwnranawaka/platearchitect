// ═══════════════════════════════════════════════════════════════
// V3 PHASE 7C — assemble "How PlateArchitect Works" deliverables
// from the recorded raw segments (REAL app footage only):
//   how-it-works_16x9_en.mp4  (1920×1080, H.264, 30fps, burned EN captions)
//   how-it-works_9x16_en.mp4  (1080×1920 …)
//   how-it-works_16x9_si.mp4 / how-it-works_9x16_si.mp4 (Sinhala captions)
//   captions_en.srt / captions_si.srt
//   how-it-works_poster.webp
// Filtergraph is written to a script file (avoids shell escaping hell).
// ═══════════════════════════════════════════════════════════════
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const FF = '".tools\\ffmpeg-9.0.2-essentials_build\\bin\\ffmpeg.exe"';
const V = 'artifacts/v3/video';
const RAW = `${V}/raw-demo`;
const ACT_A = `${RAW}/page@e1ec0764edd8c974e431ce939024efe9.webm`; // 99.64s: landing→sprint→generating→paywall
const ACT_B = `${RAW}/page@4523e20711102211a7841a18b945f89c.webm`; // 32.12s: plan→smart plate→updated
const TMP = `${V}/edit`;
fs.mkdirSync(TMP, { recursive: true });

const run = (cmd) => {
  execSync(cmd, { stdio: 'pipe', maxBuffer: 1 << 26 });
  process.stdout.write('.');
};

// ── 1. normalized clips (390×844@30, yuv420p) ──
const clips = [
  ['c1', ACT_A, 0, 11],     // landing hook
  ['c2', ACT_A, 11, 25],    // onboarding highlights
  ['c3', ACT_A, 62, 80],    // generating + paywall (declined)
  ['c4', ACT_B, 0, 9],      // dashboard plan
  ['c5', ACT_B, 9, 26],     // smart plate build→calculate
  ['c6', ACT_B, 26, 32.1],  // save/replace/updated plan
];
for (const [name, src, ss, to] of clips) {
  run(`${FF} -y -ss ${ss} -to ${to} -i "${src}" -vf "fps=30,scale=390:844:flags=lanczos,setsar=1,format=yuv420p" -an -c:v libx264 -preset fast -crf 21 "${TMP}/${name}.mp4"`);
}
console.log('\nclips normalized');

// title + outro cards (4s each, brand-styled)
const card = (name, text) => {
  const esc = text.replace(/:/g, '\\:');
  run(`${FF} -y -f lavfi -i color=c=0x07180F:s=390x844:d=4:r=30 -vf "drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':fontsize=22:fontcolor=0xC8F169:text='${esc}':x=(w-text_w)/2:y=(h-text_h)/2,format=yuv420p" -c:v libx264 -preset fast -crf 21 "${TMP}/${name}.mp4"`);
};
card('c0', 'Plate Architect');
card('c7', 'Start free - platearchitect.com');
console.log('cards built');

// concat list (c0..c7) — bare filenames: paths resolve relative to the list file
fs.writeFileSync(`${TMP}/list.txt`,
  ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'].map((c) => `file '${c}.mp4'`).join('\n'));
run(`${FF} -y -f concat -safe 0 -i "${TMP}/list.txt" -c copy "${TMP}/base.mp4"`);
const TOTAL = 4 + 11 + 14 + 18 + 9 + 17 + 6.1 + 4; // ≈ 83.1
console.log('\nbase timeline assembled');

// ── 2. caption schedule (matches the clip timeline above) ──
const T = (off) => Math.round(off * 10) / 10;
const windows = [
  { from: 0.3, to: 3.8, en: 'Your diet should fit your life.', en2: 'Not the other way around.', si: 'ඔබේ ජීවිතයට ආහාර වැඩසටහන ගැලපේ.', si2: 'අනෙක් පැත්තට නොවේ.' },
  { from: 4.5, to: 14.5, en: 'Answer 24 questions about YOU —', en2: 'foods sold in your country.', si: 'ඔබ ගැන ප්‍රශ්න 24ක් —', si2: 'ඔබේ රටේම ආහාරෙන්.' },
  { from: 15.0, to: 22.0, en: 'Sinhala or English.', en2: 'Takes about 4 minutes.', si: 'සිංහලෙන් හෝ ඉංග්‍රීසියෙන්.', si2: 'මිනිත්තු 4ක් පමණයි.' },
  { from: 22.5, to: 28.5, en: '8 health signals most apps never ask.', en2: '', si: 'බොහෝ යෙදුම් නොඅසන සෞඛ්‍ය සංඥා 8ක්.', si2: '' },
  { from: 29.0, to: 40.0, en: 'Your plan is generated —', en2: 'and audited by 29 checks before you see it.', si: 'වැඩසටහන සැකසෙනවා —', si2: 'ඔබට ලැබෙන්න කලින් පරීක්ෂණ 29කින් තහවුරු කර තිබෙනවා.' },
  { from: 47.5, to: 55.5, en: 'A 7-day plan from local dishes,', en2: 'synced to live weather.', si: 'දේශීය කෑමෙන් දින 7ක වැඩසටහන —', si2: 'සජීවී කාලගුණයට අනුව.' },
  { from: 56.5, to: 70.0, en: 'Build YOUR plate: rice, fish curry, dhal,', en2: 'beans, pol sambol — honest portions.', si: 'ඔබේ පිඟම හදන්න: බත්, මාළු කරි, පරිප්පු,', si2: 'බෝංචි, පොල් සම්බෝල — නිවැරදි ප්‍රමාණ.' },
  { from: 70.5, to: 76.5, en: 'Household measures you know —', en2: 'save it, swap it into your plan.', si: 'හැඳියක්, කෝප්පයක් — ඔබේ මිනුම්වලින්.', si2: 'සුරකින්න, සැලසුමට මාරු කරන්න.' },
  { from: 76.8, to: 79.0, en: 'Planned and actually-eaten meals', en2: 'stay separate — always honest.', si: 'සැලසුම සහ කෑ දේ වෙන් වෙන්ව —', si2: 'සැමවිටම අවංකව.' },
  { from: 79.3, to: 82.9, en: 'Eat the foods you love. Start free —', en2: 'platearchitect.com', si: 'ඔබ ආදරේ කරන කෑම කන්න. නොමිලේ පටන් ගන්න —', si2: 'platearchitect.com' },
];

const srtTime = (s) => {
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(Math.floor(s % 60)).padStart(2, '0');
  const ms = String(Math.round((s % 1) * 1000)).padStart(3, '0');
  return `${h}:${m}:${sec},${ms}`;
};
const buildSrt = (lang, path) => {
  const lines = [];
  windows.forEach((w, i) => {
    const a = lang === 'en' ? [w.en, w.en2] : [w.si, w.si2];
    const text = a.filter(Boolean).join('\n');
    lines.push(`${i + 1}\n${srtTime(w.from)} --> ${srtTime(w.to)}\n${text}\n`);
  });
  fs.writeFileSync(path, lines.join('\n'), 'utf8');
};
buildSrt('en', `${V}/captions_en.srt`);
buildSrt('si', `${V}/captions_si.srt`);
console.log('srt files written');

// ── 3. compose outputs ──
const esc = (t) => t.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\u2019").replace(/,/g, '\\,');

const buildCaptions = (lang, font, size) =>
  windows.map((w, i) => {
    const l1 = lang === 'en' ? w.en : w.si;
    const l2 = lang === 'en' ? w.en2 : w.si2;
    const on = `between(t,${w.from},${w.to})`;
    const d1 = `drawtext=fontfile='${font}':fontsize=${size}:fontcolor=0xF3EDDC:borderw=2:bordercolor=0x07180F@0.9:text='${esc(l1)}':x=(w-text_w)/2:y=h-${Math.round(size * 3.1)}:enable='${on}'`;
    const d2 = l2
      ? `drawtext=fontfile='${font}':fontsize=${Math.round(size * 0.82)}:fontcolor=0xC8F169:borderw=2:bordercolor=0x07180F@0.9:text='${esc(l2)}':x=(w-text_w)/2:y=h-${Math.round(size * 1.9)}:enable='${on}'`
      : null;
    return d2 ? `${d1},${d2}` : d1;
  }).join(',');

const compose = (outName, W, H, phoneH, phoneY, lang, font, capSize) => {
  const phoneW = Math.round(phoneH * (390 / 844));
  const x = Math.round((W - phoneW) / 2);
  const captions = buildCaptions(lang, font, capSize);
  const filter =
    `color=c=0x07180F:s=${W}x${H}:r=30:d=9999[bg];` +
    `[0:v]scale=${phoneW}:${phoneH}:flags=lanczos[phone];` +
    `[bg][phone]overlay=x=${x}:y=${phoneY}:shortest=0,${captions},format=yuv420p[v]`;
  fs.writeFileSync(`${TMP}/filter_${outName}.txt`, filter);
  // ffmpeg 9 dropped -filter_complex_script → pass the graph inline
  // (safe: no double quotes / cmd metacharacters inside the graph)
  run(`${FF} -y -i "${TMP}/base.mp4" -filter_complex "${filter.replace(/"/g, '')}" -map "[v]" -t 83.5 -r 30 -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p -movflags +faststart "${V}/${outName}"`);
};

compose('how-it-works_16x9_en.mp4', 1920, 1080, 920, 60, 'en', 'C\\:/Windows/Fonts/arial.ttf', 44);
console.log('\n16x9 en done');
compose('how-it-works_9x16_en.mp4', 1080, 1920, 1560, 100, 'en', 'C\\:/Windows/Fonts/arial.ttf', 52);
console.log('\n9x16 en done');
compose('how-it-works_16x9_si.mp4', 1920, 1080, 920, 60, 'si', 'C\\:/Windows/Fonts/Nirmala.ttf', 44);
console.log('\n16x9 si done');
compose('how-it-works_9x16_si.mp4', 1080, 1920, 1560, 100, 'si', 'C\\:/Windows/Fonts/Nirmala.ttf', 52);
console.log('\n9x16 si done');

// ── 4. poster (WebP from a signature moment) ──
run(`${FF} -y -ss 55 -i "${V}/how-it-works_16x9_en.mp4" -frames:v 1 -vf scale=960:-2 -c:v libwebp -quality 82 "${V}/how-it-works_poster.webp"`);
console.log('\nposter done');
console.log('ALL_VIDEO_OUTPUTS_BUILT');
