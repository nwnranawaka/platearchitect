// One-off: wire campaign funnel events into the three app components.
import fs from 'node:fs';

const jobs = [
  {
    p: 'src/components/ai-diet/OnboardingQuestionnaire.tsx',
    marker: 'assessment_start',
    anchor: 'const [step, setStep] = useState(0);',
    insert: "  useEffect(() => { void import('@/lib/campaign').then((c) => c.track('assessment_start')); }, []);",
  },
  {
    p: 'src/components/ai-diet/GeneratingScreen.tsx',
    marker: 'assessment_complete',
    anchor: 'const [phase, setPhase] = useState(0);',
    insert: "  useEffect(() => { void import('@/lib/campaign').then((c) => c.track('assessment_complete')); }, []);",
  },
  {
    p: 'src/components/ai-diet/StripePaywall.tsx',
    marker: 'stripe_checkout_start',
    anchor: "    setCheckout('redirecting');",
    insert: "    void import('@/lib/campaign').then((c) => c.track('stripe_checkout_start', { plan: offer }));",
  },
];

for (const j of jobs) {
  let s = fs.readFileSync(j.p, 'utf8');
  if (s.includes(j.marker)) {
    console.log('skip (already wired):', j.p);
    continue;
  }
  if (!s.includes(j.anchor)) {
    console.error('ANCHOR NOT FOUND in', j.p);
    process.exit(1);
  }
  s = s.replace(j.anchor, `${j.anchor}\n${j.insert}`);
  fs.writeFileSync(j.p, s);
  console.log('wired', j.marker, '→', j.p);
}
