// One-off: one-click WhatsApp slip buttons (prefilled message) in the three
// bank-transfer blocks: paywall (knows email), founder-48 campaign, /lk pricing.
import fs from 'node:fs';

const waHref = (msg) => 'https://wa.me/94729567777?text=' + encodeURIComponent(msg);

// ── 1. StripePaywall — email known ──
let p = 'src/components/ai-diet/StripePaywall.tsx';
let s = fs.readFileSync(p, 'utf8');
const a1 = "                    <li>Receipt screenshot එක WhatsApp <b className=\"text-white/80\">+94 72 956 7777</b> අංකයට යවන්න.</li>";
const b1 = [
  '                    <li>Receipt screenshot එක WhatsApp <b className="text-white/80">+94 72 956 7777</b> අංකයට යවන්න.</li>',
  '                  </ol>',
  '                  <a',
  '                    href={\'' + waHref("Hi! Here's my bank-transfer slip for Plate Architect. My Ref email: ") + '\' + encodeURIComponent(email ?? \'\')}',
  '                    target="_blank" rel="noopener noreferrer"',
  '                    onClick={() => void import(\'@/lib/campaign\').then((c) => c.track(\'whatsapp_click\', { placement: \'paywall_bank\' }))}',
  '                    data-wa-slip="1"',
  '                    className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-black transition-transform hover:scale-[1.01]"',
  '                  >',
  '                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a12 12 0 0 1-4.9-3.1 10 10 0 0 1-2-3.3c-.2-.7 0-1.3.3-1.7l.6-.7c.2-.2.5-.2.7-.2h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3 0 .6.4.7 1 1.4 1.7 1.9.5.4 1 .7 1.6.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.3.4.5.1.3 0 .8-.1 1Z"/></svg>',
  '                    Send slip on WhatsApp — one click',
  '                  </a>',
].join('\n');
// the original <ol> closes right after that <li> — remove the now-duplicated close
if (!s.includes(a1)) { console.error('paywall anchor missing'); process.exit(1); }
const afterA1 = s.slice(s.indexOf(a1) + a1.length, s.indexOf(a1) + a1.length + 30);
s = s.replace(a1 + '\n                  </ol>', b1);
fs.writeFileSync(p, s);
console.log('paywall WhatsApp button added (ol close was:', JSON.stringify(afterA1), ')');

// ── 2. Founder48 campaign bank block — generic prefill ──
p = 'src/components/ai-diet/Founder48.tsx';
s = fs.readFileSync(p, 'utf8');
const a2 = '                  <li>පැය 24ක් ඇතුළත ඔබේ ගිණුම Lifetime ලෙස upgrade වේ.</li>';
const b2 = [
  '                  <li>පැය 24ක් ඇතුළත ඔබේ ගිණුම Lifetime ලෙස upgrade වේ.</li>',
  '                </ol>',
  '                <a',
  "                  href='" + waHref("Hi! I'm sending my bank-transfer slip for the Plate Architect founder offer (රු 14,900). My Ref email: ") + "'",
  "                  target=\"_blank\" rel=\"noopener noreferrer\"",
  "                  onClick={() => track('whatsapp_click', { placement: 'founder48_bank' })}",
  "                  data-wa-slip=\"1\"",
  "                  className=\"mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] font-bold text-black transition-transform hover:scale-[1.01]\"",
  '                >',
  '                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a12 12 0 0 1-4.9-3.1 10 10 0 0 1-2-3.3c-.2-.7 0-1.3.3-1.7l.6-.7c.2-.2.5-.2.7-.2h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3 0 .6.4.7 1 1.4 1.7 1.9.5.4 1 .7 1.6.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.3.4.5.1.3 0 .8-.1 1Z"/></svg>',
  '                  Send slip on WhatsApp — one click',
  '                </a>',
].join('\n');
if (!s.includes(a2)) { console.error('founder48 anchor missing'); process.exit(1); }
s = s.replace(a2 + '\n                </ol>', b2);
fs.writeFileSync(p, s);
console.log('founder48 WhatsApp button added');

// ── 3. /lk pricing bank box ──
p = 'src/app/lk/page.tsx';
s = fs.readFileSync(p, 'utf8');
const a3 = 'WhatsApp <b className="text-white/80">+94 72 956 7777</b> අංකයට එවන්න — පැය 24ක් ඇතුළත ඔබේ ගිණුම upgrade වේ.';
const b3 = a3 + `
            </p>
            <a
              href="${waHref("Hi! Here's my bank-transfer slip for Plate Architect. My Ref email: ")}"
              target="_blank" rel="noopener noreferrer"
              data-wa-slip="1"
              className="mt-3 flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 font-bold text-black transition-transform hover:scale-[1.01]"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a12 12 0 0 1-4.9-3.1 10 10 0 0 1-2-3.3c-.2-.7 0-1.3.3-1.7l.6-.7c.2-.2.5-.2.7-.2h.5c.2 0 .4 0 .6.4l.8 1.9c.1.2.1.4 0 .6l-.4.5c-.1.2-.2.3 0 .6.4.7 1 1.4 1.7 1.9.5.4 1 .7 1.6.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.3.4.5.1.3 0 .8-.1 1Z"/></svg>
              Send slip on WhatsApp — one click
            </a>`;
if (!s.includes(a3)) { console.error('lk anchor missing'); process.exit(1); }
s = s.replace(a3, b3);
fs.writeFileSync(p, s);
console.log('/lk WhatsApp button added');
