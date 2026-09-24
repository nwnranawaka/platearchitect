// One-off: update Founder48 Countdown/PrimaryCta call sites after hoisting.
import fs from 'node:fs';
const p = 'src/components/ai-diet/Founder48.tsx';
let s = fs.readFileSync(p, 'utf8');
s = s.replace('<Countdown compact />', '<Countdown active={live} hh={hh} mm={mm} ss={ss} compact />');
s = s.split('<Countdown />').join('<Countdown active={live} hh={hh} mm={mm} ss={ss} />');
s = s.replace('<PrimaryCta placement="hero" />', '<PrimaryCta href={ctaHref} onCta={cta} placement="hero" />');
s = s.replace('<PrimaryCta placement="offer_card"', '<PrimaryCta href={ctaHref} onCta={cta} placement="offer_card"');
s = s.replace('<PrimaryCta placement="faq_bottom" />', '<PrimaryCta href={ctaHref} onCta={cta} placement="faq_bottom" />');
fs.writeFileSync(p, s);
console.log('call sites updated');
