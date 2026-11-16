// ═══════════════════════════════════════════════════════════════
// AUTH-FLOW AUDIT — drives the complete session lifecycle that the
// social logins ride on (email path is fully controllable headlessly).
// Covers the bugs found on 2026-09-16: session ignored because of a
// stale localStorage pid, pending sessions never upgrading to bound,
// anonymous users with no resume path.
// ═══════════════════════════════════════════════════════════════
const BASE = process.env.BASE ?? 'https://platearchitect.com';
const results = [];
const ok = (n, c, d = '') => { results.push(c); console.log(`${c ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`); };
const jpost = async (path, body, cookie) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null), setCookie: r.headers.get('set-cookie') ?? '' };
};
const jget = async (path, cookie) => {
  const r = await fetch(BASE + path, { headers: cookie ? { Cookie: cookie } : {} });
  return { status: r.status, body: await r.json().catch(() => null), setCookie: r.headers.get('set-cookie') ?? '' };
};
const cookieOf = (sc, name) => sc.split(';').map((s) => s.trim()).find((s) => s.startsWith(name + '=')) ?? null;

const email = `authflow${Date.now()}@example.lk`;

// 1. register → pending session cookie
const reg = await jpost('/api/auth/email', { name: 'Auth Flow', email });
const pendingCookie = cookieOf(reg.setCookie, 'pa_user');
ok('email signup mints pending cookie', reg.status === 200 && !!pendingCookie, pendingCookie?.slice(0, 14) + '…');

// 2. me with pending + NO profile yet → stays pending (no false upgrade)
const me1 = await jget('/api/auth/me', pendingCookie ?? undefined);
ok('me: pending stays pending before assessment', me1.body?.session?.kind === 'pending' && me1.body.session.email === email.toLowerCase());

// 3. complete assessment with the pending cookie → response must RE-MINT a BOUND cookie
const prof = await jpost('/api/profile', {
  goal: 'fat_loss', country: 'Sri Lanka', city: 'Colombo', diet: 'omnivore', allergies: [],
  age: 30, gender: 'male', weightKg: 75, heightCm: 173, workoutFreq: '3_4', workoutType: 'mixed',
  sleepHours: 7, stressLevel: 'moderate', cyclePhase: null, macroPref: 'balanced', cookingTime: 30,
  fullName: '', email: '', whatsapp: '', cuisinePref: 'local',
}, pendingCookie ?? undefined);
const boundCookie = cookieOf(prof.setCookie, 'pa_user');
ok('assessment response re-mints BOUND cookie', prof.status === 200 && !!prof.body?.profileId && !!boundCookie?.startsWith('pa_user=p.'), boundCookie?.slice(0, 16) + '…');

// 4. AUDIT 2026-11 (P0-1 fix): an UNVERIFIED email-native pending session
//    must NEVER auto-upgrade when its email matches an existing profile —
//    that equality check was the account-takeover hole. It stays pending
//    with NO profile payload until /api/auth/verify proves the mailbox.
const me2 = await jget('/api/auth/me', pendingCookie ?? undefined);
ok('me: unverified pending does NOT auto-bind to existing profile (P0-1 fix)', me2.body?.session?.kind === 'pending' && !me2.body.session.profile, `kind=${me2.body?.session?.kind}`);

// 4b. a WRONG code must be rejected (fail-closed)
const badVerify = await jpost('/api/auth/verify', { code: '000000' }, pendingCookie ?? undefined);
ok('verify: wrong code rejected', badVerify.status === 400);

// 5. returning user on a fresh device: NEW pending session, same email →
//    server responds codeRequired:true (mailbox proof required) and the
//    pending cookie still mints (so the client can collect the code).
const reg2 = await jpost('/api/auth/email', { name: 'Auth Flow', email });
const freshPending = cookieOf(reg2.setCookie, 'pa_user');
ok('fresh login (same email) demands mailbox proof', reg2.body?.codeRequired === true && !!freshPending?.startsWith('pa_user=n.'), `codeRequired=${reg2.body?.codeRequired}`);
const me3 = await jget('/api/auth/me', freshPending ?? undefined);
ok('fresh pending (unverified) yields no profile data', me3.body?.session?.kind === 'pending' && !me3.body.session.profile, `kind=${me3.body?.session?.kind}`);

// 6. plan is reachable for the bound session's profile
const plan = await jget(`/api/plan?profileId=${prof.body.profileId}`);
ok('plan endpoint serves the profile', plan.status === 200 && !!plan.body?.profile, `preview=${plan.body?.blurredPreview ? 'yes' : 'no'}`);

// 7. generate + verify plan exists (full loop)
await jpost('/api/generate-plan', { profileId: prof.body.profileId });
await new Promise((r) => setTimeout(r, 4000));
const plan2 = await jget(`/api/plan?profileId=${prof.body.profileId}`);
ok('generated plan visible', !!plan2.body?.blurredPreview?.sampleMeals?.length, `${plan2.body?.blurredPreview?.sampleMeals?.length} teaser meals`);

// 7b. BOUND-cookie parsing regression: the bound cookie (p.<id>.<exp>.<sig>)
// must parse DIRECTLY (the 2026-09-16 bug: a length-4 check rejected the
// 3-part value — every social login session was silently dropped).
const boundOnly = await jget('/api/auth/me', boundCookie ?? undefined);
ok('bound cookie parses directly (no upgrade path)', boundOnly.body?.session?.kind === 'bound' && boundOnly.body.session.profile?.id === prof.body.profileId && boundOnly.body.session.upgradedFromPending === undefined);

// 8. logout clears the session
const out = await fetch(BASE + '/api/auth/logout', { method: 'POST', headers: { Cookie: boundCookie ?? '' } });
const cleared = cookieOf(out.headers.get('set-cookie') ?? '', 'pa_user');
const me4 = await jget('/api/auth/me', cleared ?? undefined);
ok('logout clears session', out.status === 200 && me4.body?.session === null);

// 9. OAuth state cookie flow: start mints pa_oauth. A wrong state now
// SELF-HEALS once (redirects back to the provider handshake — heals the
// double-click race); with the retry marker present it fails to /?auth=state.
const start = await fetch(BASE + '/api/auth/start?provider=google', { redirect: 'manual' });
const oauthCookie = cookieOf(start.headers.get('set-cookie') ?? '', 'pa_oauth');
ok('start mints signed state cookie', start.status === 307 && !!oauthCookie);
const badCb = await fetch(BASE + '/api/auth/callback/google?code=x&state=wrong', { redirect: 'manual', headers: { Cookie: oauthCookie ?? '' } });
ok('wrong state (first hit) self-heals → restart handshake', badCb.status === 307 && (badCb.headers.get('location') ?? '').includes('/api/auth/start?provider=google'), `${badCb.headers.get('location')?.slice(0, 50)}`);
const badCb2 = await fetch(BASE + '/api/auth/callback/google?code=x&state=wrong', { redirect: 'manual', headers: { Cookie: `${oauthCookie ?? ''}; pa_retry=1` } });
ok('wrong state (retry spent) → /?auth=state, no loop', badCb2.status === 307 && (badCb2.headers.get('location') ?? '').includes('auth=state'), `${badCb2.headers.get('location')?.slice(0, 40)}`);

const fails = results.filter((x) => !x).length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails ? 1 : 0);
