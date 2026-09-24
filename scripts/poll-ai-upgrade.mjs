// Drive + verify the resumable AI upgrade: poll /api/plan (each poll
// advances the pipeline) until engine flips to 'ai'.
const BASE = 'https://ai-diet-architect.usa-fad.workers.dev';
const profileId = process.argv[2];
if (!profileId) { console.log('usage: node poll-ai-upgrade.mjs <profileId>'); process.exit(1); }

for (let i = 0; i < 30; i++) {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/plan?profileId=${profileId}`);
  const body = await res.json();
  const plan = body?.plan ?? {};
  console.log(`[${i}] ${Date.now() - t0}ms engine=${body.engine ?? plan.engine} days=${plan.days?.length ?? '-'} audit=${plan.audit ? 'yes' : 'no'}`);
  if ((body.engine ?? plan.engine) === 'ai') {
    console.log('\nAI UPGRADE LANDED');
    const d0 = plan.days?.[0];
    console.log('day1:', JSON.stringify(d0).slice(0, 500));
    console.log('audit:', JSON.stringify({ score: plan.audit?.score, passed: plan.audit?.checksPassed, total: plan.audit?.checksTotal }));
    break;
  }
  await new Promise((r) => setTimeout(r, 8_000));
}
