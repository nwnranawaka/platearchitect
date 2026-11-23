// Fix pass: profilePic plumbing through the store + Dashboard props,
// foods attribute lens `fat` field, per TS errors after the Stitch build.
import fs from 'node:fs';

// 1. store.ts — widen ProfileSummary with the fields the app actually passes
let st = fs.readFileSync('src/lib/store.ts', 'utf8');
if (!st.includes('profilePic')) {
  st = st.replace(
    '  fullName?: string | null;\n  email?: string | null;\n}',
    '  fullName?: string | null;\n  email?: string | null;\n  profilePic?: string | null;\n  engine?: string | null;\n  hasPlan?: boolean;\n}',
  );
  fs.writeFileSync('src/lib/store.ts', st);
  console.log('store.ts widened');
} else console.log('store.ts already has profilePic');

// 2. Dashboard — accept onProfileUpdate prop
let d = fs.readFileSync('src/components/ai-diet/Dashboard.tsx', 'utf8');
if (!d.includes('onProfileUpdate')) {
  d = d.replace(
    'export default function Dashboard({ profile, plan, weather, onSignOut, onPlanUpdate }: Props) {',
    'export default function Dashboard({ profile, plan, weather, onSignOut, onPlanUpdate, onProfileUpdate }: Props) {',
  );
  d = d.replace(
    'onSaved={(p) => setProfile({ ...profile, ...p })}',
    'onSaved={(p) => { setProfile({ ...profile, ...p }); onProfileUpdate?.(p); }}',
  );
  fs.writeFileSync('src/components/ai-diet/Dashboard.tsx', d);
  console.log('Dashboard onProfileUpdate wired');
} else console.log('Dashboard already wired');

// Dashboard Props interface
let d2 = fs.readFileSync('src/components/ai-diet/Dashboard.tsx', 'utf8');
if (!d2.includes('onProfileUpdate?')) {
  d2 = d2.replace(
    /interface Props \{([^}]*)\}/,
    (m, inner) => `interface Props {${inner}\n  onProfileUpdate?: (p: Partial<ProfileSummary>) => void;\n}`,
  );
  fs.writeFileSync('src/components/ai-diet/Dashboard.tsx', d2);
  console.log('Dashboard Props extended');
}

// 3. page.tsx — pass it through to the store
let pg = fs.readFileSync('src/app/page.tsx', 'utf8');
if (!pg.includes('onProfileUpdate')) {
  pg = pg.replace(
    /<Dashboard ([^/]*?)\/>/,
    (m, inner) => `<Dashboard ${inner.trimEnd()} onProfileUpdate={(p) => setProfile({ ...(profile ?? {}), ...p })} />`,
  );
  fs.writeFileSync('src/app/page.tsx', pg);
  console.log('page.tsx Dashboard wired:', pg.includes('onProfileUpdate'));
}

// 4. foods attribute lens fat param
let at = fs.readFileSync('src/app/foods/[slug]/[attribute]/page.tsx', 'utf8');
at = at.replace(
  '(f: { glycemic_index: number; carbs: number; protein: number; fiber: number; calories: number })',
  '(f: { glycemic_index: number; carbs: number; protein: number; fiber: number; calories: number; fat: number })',
);
fs.writeFileSync('src/app/foods/[slug]/[attribute]/page.tsx', at);
console.log('lens fat param fixed');
