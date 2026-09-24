// Diagnose file encoding damage after PowerShell Set-Content edits.
import fs from 'node:fs';

const files = [
  'src/components/ai-diet/Landing.tsx',
  'src/components/ai-diet/Founder48.tsx',
  'src/components/ai-diet/StripePaywall.tsx',
  'src/components/ai-diet/OnboardingQuestionnaire.tsx',
  'src/components/ai-diet/GeneratingScreen.tsx',
  'scripts/scan-sinhala.mjs',
  'scripts/verify-founder48-preview.mjs',
];

for (const f of files) {
  const buf = fs.readFileSync(f);
  const head = [...buf.slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
  const utf16 = buf[0] === 0xff && buf[1] === 0xfe;
  const bom = buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
  let txt = '';
  let bad = false;
  try {
    txt = buf.toString('utf8');
  } catch {
    bad = true;
  }
  const repl = (txt.match(/\uFFFD/g) ?? []).length;
  const sinhala = (txt.match(/[\u0D80-\u0DFF]/g) ?? []).length;
  // detect UTF-16LE-by-mistake: ASCII chars interleaved with NULs
  const nul = (buf.slice(0, 2000).filter((b) => b === 0).length);
  console.log(`${f}\n  head=${head} utf16le=${utf16} bom=${bom} parseFail=${bad} replacementChars=${repl} sinhalaChars=${sinhala} nulInFirst2k=${nul}`);
}
