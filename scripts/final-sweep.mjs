// Final go-live sweep on platearchitect.com: GDPR export, legal, manifest,
// legacy workers.dev still healthy, checkout on new domain binds origin.
const BASE = 'https://platearchitect.com';

const exp = await fetch(BASE + '/api/export?profileId=cmtrf7qlr000301s6pglvak3x');
console.log('GDPR export:', exp.status, '| disposition:', exp.headers.get('content-disposition')?.slice(0, 60) ?? '(none)');
if (exp.ok) {
  const j = await exp.json().catch(() => null);
  console.log('  export payload:', j ? 'valid JSON, profile=' + (j.profile?.id ?? j.profileId ?? 'n/a') : 'not JSON');
}

const co = await fetch(BASE + '/api/checkout'); // GET = config probe
console.log('checkout config GET:', co.status, JSON.stringify(await co.json().catch(() => null)));

const man = await fetch(BASE + '/manifest.webmanifest').then((r) => r.json());
console.log('manifest name:', man.name, '| short_name:', man.short_name);

const legacy = await fetch('https://ai-diet-architect.usa-fad.workers.dev/api/health').then((r) => r.json());
console.log('legacy workers.dev health:', legacy.ok ? 'ok' : 'FAIL', '| stripe:', legacy.checks?.stripe);

const swap = await fetch(BASE + '/api/plan/swap-options', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileId: 'cmtrf7qlr000301s6pglvak3x', day: 3, slot: 'lunch' }),
}).then((r) => r.json());
console.log('swap-options on new domain:', swap.candidates?.length + ' options, first=' + swap.candidates?.[0]?.name);
