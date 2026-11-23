// Copy refactor batch 2 — literal Sinhala (no unicode-escape guesswork).
import fs from 'node:fs';

const edits = [
  ['src/app/lk/page.tsx', [
    ['ස්වාධීන විභාගකරු', 'ස්වාධීන ආරක්ෂණ පරීක්ෂක (Safety Auditor)', 'pillar2 title'],
    ['ප්‍රෝටීන් නැංගුරම් කළ', 'ප්‍රෝටීන් බහුල (High Protein) — ', 'gallery alt morning'],
    ['ප්‍රෝටීන් නැංගුරම්,', 'ප්‍රෝටීන් බහුල (High Protein),', 'gallery note'],
    ['ප්‍රතිසාධන-බර මැක්‍රෝ', 'රාත්‍රී මාංශපේශී ප්‍රතිසාධනය (Muscle Recovery)', 'gallery evening note'],
    ['බත් ඇට', 'සුවඳැල් බත්', 'marquee bat eta'],
  ]],
  ['src/components/ai-diet/HowItWorksVideo.tsx', [
    ['ඔබේ පිඟම හදන්න', 'ඔබේ පිඟාන හදන්න', 'video pilana typo'],
  ]],
  ['src/lib/pricing.ts', [
    ['දෛනික පෙරහර', 'දෛනික ජීව ලුහුබැඳීම (Daily Bio-Tracking)', 'pricing daily bio-tracking'],
  ]],
];

for (const [file, pairs] of edits) {
  let s = fs.readFileSync(file, 'utf8');
  for (const [from, to, label] of pairs) {
    if (s.includes(from)) { s = s.split(from).join(to); console.log(`${file}: ${label} ✓`); }
    else console.log(`${file}: MISSING — ${label}`);
  }
  fs.writeFileSync(file, s);
}
