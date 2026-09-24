// One-off: add bottom spacer after </Tabs> so the fixed mobile bar covers nothing.
import fs from 'node:fs';
const p = 'src/components/ai-diet/Dashboard.tsx';
let s = fs.readFileSync(p, 'utf8');
const a = `        </Tabs>

        {/* ── compliance footer ── */}`;
const b = `        </Tabs>

        {/* spacer so the fixed mobile tab bar never covers content */}
        <div className="h-20 sm:hidden" aria-hidden />

        {/* ── compliance footer ── */}`;
if (!s.includes(a)) { console.error('ANCHOR NOT FOUND'); process.exit(1); }
s = s.replace(a, b);
fs.writeFileSync(p, s);
console.log('spacer added');
