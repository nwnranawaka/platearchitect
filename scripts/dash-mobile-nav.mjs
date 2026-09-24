// One-off: Dashboard mobile-app navigation (meal plan first + bottom tab bar).
import fs from 'node:fs';
const p = 'src/components/ai-diet/Dashboard.tsx';
let s = fs.readFileSync(p, 'utf8');

// 1. hoist the tab list into a module const (used by top strip + bottom bar)
const oldTabs = `        <Tabs defaultValue="coach" className="w-full">
          <TabsList className="bg-white/5 border border-white/10 rounded-2xl p-1 h-auto w-full justify-start overflow-x-auto god-scrollbar">
            {[
              ['coach', 'My Day', Activity],
              ['plan', 'My Meals', UtensilsCrossed],
              ['signals', 'My Body', Sparkles],
              ['macros', 'My Numbers', Gauge],
              ['weather', "Today's Weather", CloudSun],
              ['recipes', 'Recipes', BookOpen],
            ].map(([v, label, Icon]) => (
              <TabsTrigger key={v as string} value={v as string}
                className="text-white/55 hover:text-white data-[state=active]:bg-gradient-to-b data-[state=active]:from-[#C8F169] data-[state=active]:to-[#A9D94A] data-[state=active]:text-black data-[state=active]:hover:text-black god-touch-min rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold gap-1.5 data-[state=active]:shadow-[0_0_20px_rgba(169,217,74,0.3)] whitespace-nowrap">
                <Icon className="h-4 w-4" /> {label as string}
              </TabsTrigger>
            ))}
          </TabsList>`;
const newTabs = `        <Tabs defaultValue="plan" className="w-full">
          <TabsList className="hidden sm:flex bg-white/5 border border-white/10 rounded-2xl p-1 h-auto w-full justify-start overflow-x-auto god-scrollbar">
            {DASH_TABS.map(([v, label, Icon]) => (
              <TabsTrigger key={v} value={v}
                className="text-white/55 hover:text-white data-[state=active]:bg-gradient-to-b data-[state=active]:from-[#C8F169] data-[state=active]:to-[#A9D94A] data-[state=active]:text-black data-[state=active]:hover:text-black god-touch-min rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold gap-1.5 data-[state=active]:shadow-[0_0_20px_rgba(169,217,74,0.3)] whitespace-nowrap">
                <Icon className="h-4 w-4" /> {label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ── mobile app-style bottom tab bar (meal plan first) ── */}
          <TabsList
            className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 rounded-none border-t border-white/10 bg-[#07180F]/95 backdrop-blur-md sm:hidden"
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            {DASH_TABS.map(([v, label, Icon]) => (
              <TabsTrigger key={v} value={v}
                className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-none px-0.5 py-2 text-[9px] font-semibold leading-tight text-white/50 data-[state=active]:bg-transparent data-[state=active]:text-[#C8F169] data-[state=active]:shadow-none [&>svg]:h-5 [&>svg]:w-5">
                <Icon className="h-5 w-5" /> {label}
              </TabsTrigger>
            ))}
          </TabsList>`;

if (!s.includes(oldTabs)) { console.error('TABS ANCHOR NOT FOUND'); process.exit(1); }
s = s.replace(oldTabs, newTabs);

// 2. module-level DASH_TABS const before the component
const compAnchor = 'export default function Dashboard(';
if (!s.includes(compAnchor)) { console.error('COMP ANCHOR NOT FOUND'); process.exit(1); }
s = s.replace(
  compAnchor,
  `const DASH_TABS = [
  ['coach', 'My Day', Activity],
  ['plan', 'My Meals', UtensilsCrossed],
  ['signals', 'My Body', Sparkles],
  ['macros', 'My Numbers', Gauge],
  ['weather', "Today's Weather", CloudSun],
  ['recipes', 'Recipes', BookOpen],
] as const;

${compAnchor}`,
);

fs.writeFileSync(p, s);
console.log('dashboard tabs rebuilt (plan-first + mobile bottom bar)');
