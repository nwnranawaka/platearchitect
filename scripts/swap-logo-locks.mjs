// One-off: replace the five "A" letter-mark squares with the leaf-logo
// FounderBrand component (header lockups across app surfaces).
import fs from 'node:fs';

const jobs = [
  { p: 'src/components/ai-diet/AccountGate.tsx' },
  { p: 'src/components/ai-diet/Dashboard.tsx' },
  { p: 'src/components/ai-diet/FreeDashboard.tsx' },
  { p: 'src/components/ai-diet/Landing.tsx', two: true },
  { p: 'src/app/lk/page.tsx', server: true },
];

const SQUARE_H9 = 'h-9 w-9 rounded-xl bg-gradient-to-br from-[#C8F169] to-[#7CB23D] flex items-center justify-center font-display font-black text-black shadow-[0_0_25px_rgba(169,217,74,0.35)]">A</div>';
const SQUARE_LK = 'h-9 w-9 rounded-xl bg-gradient-to-br from-[#C8F169] to-[#7CB23D] flex items-center justify-center font-black text-black">A</div>';
const SQUARE_FOOTER = 'h-8 w-8 rounded-lg bg-gradient-to-br from-[#C8F169] to-[#7CB23D] flex items-center justify-center font-display font-black text-black text-sm">A</div>';

for (const j of jobs) {
  let s = fs.readFileSync(j.p, 'utf8');
  const lines = s.split('\n');
  const idx = lines.findIndex((l) => l.includes(SQUARE_H9) || l.includes(SQUARE_LK) || l.includes(SQUARE_FOOTER));
  if (idx < 0) {
    console.log('no A-square found in', j.p);
    continue;
  }
  // replace the whole <div ...>A</div> line with the brand component
  const line = lines[idx];
  const indent = line.match(/^\s*/)[0];
  lines[idx] = `${indent}<FounderBrand variant="dark" />`;
  s = lines.join('\n');
  // add the import after the last existing @/ or relative import
  if (!s.includes('FounderBrand')) {
    const importRe = /^import .*$/m;
    const matches = [...s.matchAll(/^import .*$'.*'\;?$/gm)];
    const lastImport = matches[matches.length - 1];
    if (lastImport) {
      const insertAt = lastImport.index + lastImport[0].length;
      s = s.slice(0, insertAt) + `\nimport FounderBrand from './FounderBrand';` + s.slice(insertAt);
    }
  } else if (!/import FounderBrand/.test(s)) {
    const firstImport = s.match(/^import .*$/m);
    if (firstImport) {
      s = s.replace(firstImport[0], `import FounderBrand from './FounderBrand';\n` + firstImport[0]);
    }
  }
  fs.writeFileSync(j.p, s);
  console.log('swapped logo in', j.p, '(line', idx + 1, ')');
}
