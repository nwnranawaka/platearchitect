// One-off: add countries block to the admin campaign funnel panel.
import fs from 'node:fs';
const p = 'src/app/admin/page.tsx';
let s = fs.readFileSync(p, 'utf8');

const a1 = 'const [funnel, setFunnel] = useState<{ events: Record<string, number>; paidLaunch: number; launchSpots: number; sources:';
const b1 = 'const [funnel, setFunnel] = useState<{ events: Record<string, number>; paidLaunch: number; launchSpots: number; countries?: { country: string | null; events: number }[]; sources:';
if (!s.includes(a1)) { console.error('state anchor missing'); process.exit(1); }
s = s.replace(a1, b1);

const a2 = '                  {funnel.sources.length > 0 && (';
const b2 = `                  {(funnel.countries?.length ?? 0) > 0 && (
                    <div className="mt-4">
                      <div className="mb-1.5 text-[10px] uppercase tracking-wider text-white/35">Top countries (edge geo)</div>
                      <div className="space-y-1 text-xs">
                        {funnel.countries?.map((c, i) => (
                          <div key={i} className="flex justify-between text-white/55">
                            <span>{c.country}</span>
                            <span className="tabular-nums">{c.events}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
${a2}`;
if (!s.includes(a2)) { console.error('sources anchor missing'); process.exit(1); }
s = s.replace(a2, b2);

fs.writeFileSync(p, s);
console.log('admin countries panel added');
