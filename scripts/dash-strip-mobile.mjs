// One-off: mobile-first meal plan — hide the pre-tab stat strip on mobile
// (numbers live in the My Numbers tab + generating screen) so the plan
// header lands inside the first viewport.
import fs from 'node:fs';
const p = 'src/components/ai-diet/Dashboard.tsx';
let s = fs.readFileSync(p, 'utf8');
const a = '        {/* ── targets strip ── */}\n        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">';
const b = '        {/* ── targets strip (desktop; on mobile the My Numbers tab owns it) ── */}\n        <div className="hidden sm:grid grid-cols-4 gap-3 mb-8">';
if (!s.includes(a)) { console.error('STRIP ANCHOR MISSING'); process.exit(1); }
s = s.replace(a, b);
fs.writeFileSync(p, s);
console.log('stat strip is desktop-only now');
