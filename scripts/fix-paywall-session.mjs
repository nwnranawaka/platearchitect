// One-off: fix the "Session lost — please redo the assessment" abandonment bug.
// The paywall ignored its OWN profileId prop and read only localStorage; in
// private-mode / cleared-storage / restored-tab cases that read is empty and
// the user was told to redo the assessment even though the server session
// still exists. Resolution order now: prop → localStorage → /api/auth/me.
import fs from 'node:fs';
const p = 'src/components/ai-diet/StripePaywall.tsx';
let s = fs.readFileSync(p, 'utf8');

const a = `  const handleCheckout = async () => {
    setErr(null);
    const profileId = window.localStorage.getItem('ai-diet-architect-profile');
    if (!profileId) { setErr('Session lost — please redo the assessment.'); return; }`;
const b = `  const handleCheckout = async () => {
    setErr(null);
    // Session resolution — never bounce a real user back to the assessment:
    // 1) the profile this view was rendered with, 2) localStorage,
    // 3) the SERVER session (30d pa_user cookie survives tab abandonment,
    //    browser restarts and cleared storage in private mode).
    let profileId: string | null = propsProfileId ?? window.localStorage.getItem('ai-diet-architect-profile');
    if (!profileId) {
      try {
        const me = await fetch('/api/auth/me', { cache: 'no-store' }).then((r) => r.json());
        if (me?.session?.kind === 'bound' && me.session.profile?.id) profileId = me.session.profile.id;
      } catch { /* offline — fall through */ }
    }
    if (!profileId) { setErr('Session lost — please sign in again.'); return; }
    window.localStorage.setItem('ai-diet-architect-profile', profileId); // re-persist`;

if (!s.includes(a)) { console.error('ANCHOR MISSING'); process.exit(1); }
s = s.replace(a, b);

// rename the destructured prop so the new code can reference it unshadowed
const c = /export default function StripePaywall\(\{([^}]*)\}/;
const m = s.match(c);
if (!m) { console.error('PROPS SIG MISSING'); process.exit(1); }
s = s.replace(c, (full, inner) => `export default function StripePaywall({${String(inner).replace(/profileId/, 'propsProfileId')}}}`);

fs.writeFileSync(p, s);
console.log('paywall session fix applied');
