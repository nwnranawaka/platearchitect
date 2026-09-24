// Sinhala corruption scanner — flags the REAL danger classes on lines
// carrying Sinhala text:
//  · any Indic codepoint OUTSIDE U+0D80–U+0DFF (Devanagari/Tamil/etc.
//    lookalikes — the classic AI-typing corruption)
//  · fullwidth/CJK punctuation & letters (U+3000–30FF, U+FF00–FFEF —
//    e.g. the fullwidth ？ corruption) and CJK compat forms U+FE30–FE4F
// Common typography (·, ✓, ≈, emoji, smart quotes) is allowed — it ships
// on the validated pages already.
// Usage: node scripts/scan-sinhala.mjs file1 file2 …
import fs from 'node:fs';

const danger = (c) => {
  const x = c.codePointAt(0) ?? 0;
  if (x >= 0x0900 && x <= 0x109f && !(x >= 0x0d80 && x <= 0x0dff)) return true; // other Indic
  if (x >= 0x3000 && x <= 0x30ff) return true; // CJK punct/kana
  if (x >= 0xff00 && x <= 0xffef) return true; // fullwidth forms
  if (x >= 0xfe30 && x <= 0xfe4f) return true; // CJK compat forms
  return false;
};

const files = process.argv.slice(2);
let bad = 0;
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    if (!/[\u0D80-\u0DFF]/.test(line)) return;
    const suspects = [...line].filter(danger);
    if (suspects.length) {
      bad++;
      console.log(`BAD ${f}:${idx + 1} suspects=[${suspects.map((c) => 'U+' + (c.codePointAt(0) ?? 0).toString(16)).join(' ')}] :: ${line.trim().slice(0, 100)}`);
    }
  });
}
console.log(bad === 0 ? 'SINHALA CLEAN' : `${bad} bad lines`);
process.exit(bad === 0 ? 0 : 1);
