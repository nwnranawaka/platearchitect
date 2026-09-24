// One-off (fixed escaping): GeneratingScreen data strip + page.tsx stats.
import fs from 'node:fs';

let p = 'src/components/ai-diet/GeneratingScreen.tsx';
let s = fs.readFileSync(p, 'utf8');

const oldProps = 'export default function GeneratingScreen({ done }: { done: boolean }) {';
const newProps = [
  'export default function GeneratingScreen({',
  '  done,',
  '  stats,',
  '}: {',
  '  done: boolean;',
  "  stats?: { kcal: number; protein: number; tdee?: number | null; water: number } | null;",
  '}) {',
].join('\n');
if (!s.includes(oldProps)) { console.error('PROPS ANCHOR MISSING'); process.exit(1); }
s = s.replace(oldProps, newProps);

const anchor = '      {/* phase list — drawn checks, honest order of operations */}';
const chips = [
  '      {/* free-user data teaser — THEIR numbers, computed and already real */}',
  '      {stats && phase >= 1 && (',
  '        <motion.div',
  '          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}',
  '          className="mt-7 grid w-full max-w-md grid-cols-2 gap-2.5 sm:grid-cols-4 relative z-10"',
  '        >',
  '          {[',
  "            ['Target', `${Math.round(stats.kcal)} kcal`],",
  "            ['Protein', `${Math.round(stats.protein)} g`],",
  "            ['TDEE', stats.tdee ? `${Math.round(stats.tdee)} kcal` : null],",
  "            ['Water', `${stats.water} L`],",
  '          ].filter((x) => x[1]).map(([label, value]) => (',
  "            <div key={label as string} className=\"god-panel rounded-xl px-3 py-2.5 text-left\">",
  '              <div className="text-[9px] uppercase tracking-wider text-white/35">{label}</div>',
  '              <div className="font-display text-sm font-bold text-[#C8F169] tabular-nums">{value}</div>',
  '            </div>',
  '          ))}',
  '        </motion.div>',
  '      )}',
  '',
  anchor,
].join('\n');
if (!s.includes(anchor)) { console.error('PHASE ANCHOR MISSING'); process.exit(1); }
s = s.replace(anchor, chips);
fs.writeFileSync(p, s);
console.log('generating screen stats added');

p = 'src/app/page.tsx';
s = fs.readFileSync(p, 'utf8');
const a = "case 'generating':\n      return <GeneratingScreen done={genDone} />;";
const b = [
  "case 'generating':",
  '      return (',
  '        <GeneratingScreen',
  '          done={genDone}',
  '          stats={profile ? { kcal: profile.targetCalories, protein: profile.proteinTarget, tdee: profile.tdee, water: profile.waterTarget } : null}',
  '        />',
  '      );',
].join('\n');
if (!s.includes(a)) { console.error('PAGE ANCHOR MISSING'); process.exit(1); }
s = s.replace(a, b);
fs.writeFileSync(p, s);
console.log('page passes stats');
