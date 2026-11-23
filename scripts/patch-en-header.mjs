// Fix D — EN landing header: a mobile-visible Log in link (opens the
// AccountGate, which contains the Google/Facebook buttons). SocialRow stays
// sm+ only to avoid 360px overflow; mobile users get social login inside
// the gate after tapping Log in.
import fs from 'node:fs';

const f = 'src/components/ai-diet/Landing.tsx';
let s = fs.readFileSync(f, 'utf8');

const from = `            <SocialRow className="hidden sm:flex" />
            <Button onClick={onStart} size="sm" className="god-btn-gold rounded-lg h-11 sm:h-9 font-semibold">
              Start Assessment
            </Button>`;

const to = `            <a href="/?login=1" className="sm:hidden inline-flex items-center px-1 py-2 text-xs font-semibold text-white/70 hover:text-white transition-colors">Log in</a>
            <SocialRow className="hidden sm:flex" />
            <Button onClick={onStart} size="sm" className="god-btn-gold rounded-lg h-11 sm:h-9 font-semibold">
              Start
            </Button>`;

if (s.includes(from)) { s = s.replace(from, to); fs.writeFileSync(f, s); console.log('EN header patched (Log in added, Start shortened on mobile)'); }
else console.log('EN header pattern miss');
