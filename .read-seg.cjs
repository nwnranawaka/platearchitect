const fs = require('fs');
const s = fs.readFileSync('src/components/ai-diet/Dashboard.tsx', 'utf8');
const i = s.indexOf('overflow-x-auto god-scrollbar');
console.log(s.slice(Math.max(0, i - 900), i + 1600));
