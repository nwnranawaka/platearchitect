// One-off: add FounderBrand imports where the logo was swapped in.
import fs from 'node:fs';

const jobs = [
  { p: 'src/components/ai-diet/AccountGate.tsx', imp: "import FounderBrand from './FounderBrand';" },
  { p: 'src/components/ai-diet/Dashboard.tsx', imp: "import FounderBrand from './FounderBrand';" },
  { p: 'src/components/ai-diet/FreeDashboard.tsx', imp: "import FounderBrand from './FounderBrand';" },
  { p: 'src/components/ai-diet/Landing.tsx', imp: "import FounderBrand from './FounderBrand';" },
  { p: 'src/app/lk/page.tsx', imp: "import FounderBrand from '@/components/ai-diet/FounderBrand';" },
];

for (const j of jobs) {
  let s = fs.readFileSync(j.p, 'utf8');
  if (s.includes(j.imp)) {
    console.log('skip (import present):', j.p);
    continue;
  }
  const m = [...s.matchAll(/^import .*$/gm)];
  if (!m.length) {
    console.error('NO IMPORTS in', j.p);
    process.exit(1);
  }
  const last = m[m.length - 1];
  const at = last.index + last[0].length;
  s = s.slice(0, at) + '\n' + j.imp + s.slice(at);
  fs.writeFileSync(j.p, s);
  console.log('import added:', j.p);
}
