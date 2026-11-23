// Defer the sync localStorage setState in the Dashboard rails effect
// (react-hooks/set-state-in-effect) — mirrors CoachTab's deferred pattern.
import fs from 'node:fs';

const f = 'src/components/ai-diet/Dashboard.tsx';
let s = fs.readFileSync(f, 'utf8');
const from = `      .catch(() => {});
    try { setSteps(Number(localStorage.getItem(\`coach-steps-\${today}\`) ?? 0)); } catch { /* private mode */ }
  }, [profile.id, today]);`;
const to = `      .catch(() => {});
    // deferred one frame — sync setState in an effect cascades renders
    const t = setTimeout(() => {
      try { setSteps(Number(localStorage.getItem(\`coach-steps-\${today}\`) ?? 0)); } catch { /* private mode */ }
    }, 0);
    return () => clearTimeout(t);
  }, [profile.id, today]);`;

if (!s.includes(from)) { console.log('pattern not found'); process.exit(1); }
s = s.replace(from, to);
fs.writeFileSync(f, s);
console.log('deferred pattern applied');
