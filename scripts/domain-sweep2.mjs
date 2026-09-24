// Final sweep via node fetch against Verisign RDAP (authoritative for .com/.net).
const candidates = [
  'platearchitect.com', 'macroarchitect.com', 'thedietarchitect.com', 'mydietarchitect.com',
  'aidietarchitect.com', 'verimeal.com', 'auditmyplate.com', 'plateblueprint.com',
  'eatarchitected.com', 'architectednutrition.com', 'veradish.com', 'mealith.com',
  'getplateproof.com', 'tryplateproof.com', 'getdietarchitect.com', 'testmyplate.com',
  'dietarchitect.net', 'mealarchitect.net', 'dietarchitects.com', 'myplatearchitect.com',
];

const available = [], taken = [], unknown = [];
for (const d of candidates) {
  const tld = d.endsWith('.com') ? 'com' : 'net';
  let code = 'ERR';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 15000);
      const r = await fetch(`https://rdap.verisign.com/${tld}/v1/domain/${d}`, { signal: ctl.signal });
      clearTimeout(timer);
      code = String(r.status);
      if (code === '200' || code === '404') break;
    } catch { code = 'ERR'; }
    await new Promise((res) => setTimeout(res, 1200));
  }
  if (code === '404') available.push(d);
  else if (code === '200') taken.push(d);
  else unknown.push(`${d}(${code})`);
  await new Promise((res) => setTimeout(res, 400));
}
console.log('AVAILABLE:', available.join(', ') || '(none)');
console.log('TAKEN:', taken.join(', ') || '(none)');
console.log('UNKNOWN:', unknown.join(', ') || '(none)');
