// One-off: tighter mobile spacing above the tabs.
import fs from 'node:fs';
const p = 'src/components/ai-diet/Dashboard.tsx';
let s = fs.readFileSync(p, 'utf8');
const a = '      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">';
const b = '      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 pb-2 sm:py-8">';
if (!s.includes(a)) { console.error('MAIN ANCHOR MISSING'); process.exit(1); }
s = s.replace(a, b);
const a2 = '          className="god-panel god-panel-gold rounded-2xl p-5 sm:p-6 mb-4 relative overflow-hidden">';
const b2 = '          className="god-panel god-panel-gold rounded-2xl p-4 sm:p-6 mb-3 sm:mb-4 relative overflow-hidden">';
if (!s.includes(a2)) { console.error('GREET ANCHOR MISSING'); process.exit(1); }
s = s.replace(a2, b2);
fs.writeFileSync(p, s);
console.log('mobile spacing tightened');
