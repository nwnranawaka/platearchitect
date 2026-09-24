// Build the branded OG/share banner (1200x630) with sharp:
// food-photo background (cover crop) + dark cinematic gradient + brand lockup.
import sharp from 'sharp';

const BG = 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d815fc383e8b.jpg'; // rich curry hero
const W = 1200, H = 630;

const bg = Buffer.from(await (await fetch(BG)).arrayBuffer());

// brand lockup as SVG — gold on dark, WCAG-strong contrast for link previews
const overlay = Buffer.from(`
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#050507" stop-opacity="0.96"/>
      <stop offset="0.52" stop-color="#050507" stop-opacity="0.88"/>
      <stop offset="1" stop-color="#050507" stop-opacity="0.42"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#f5c84c"/>
      <stop offset="1" stop-color="#d4af37"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect x="72" y="96" width="64" height="6" rx="3" fill="url(#gold)"/>
  <text x="72" y="176" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="600" fill="#00e5ff" letter-spacing="10">PLATE ARCHITECT</text>
  <text x="70" y="286" font-family="Segoe UI, Arial, sans-serif" font-size="76" font-weight="800" fill="#ffffff">The last diet plan</text>
  <text x="70" y="372" font-family="Segoe UI, Arial, sans-serif" font-size="76" font-weight="800" fill="url(#gold)">you'll ever need.</text>
  <text x="72" y="436" font-family="Segoe UI, Arial, sans-serif" font-size="27" font-weight="400" fill="#c9cdd4">AI-built from foods actually sold in your country —</text>
  <text x="72" y="472" font-family="Segoe UI, Arial, sans-serif" font-size="27" font-weight="400" fill="#c9cdd4">weather-synced, NASM-standard, audited by 27 gates.</text>
  <rect x="72" y="524" width="318" height="44" rx="22" fill="none" stroke="#f5c84c" stroke-opacity="0.65" stroke-width="1.5"/>
  <text x="98" y="552" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="600" fill="#f5c84c">27-GATE AUDIT · NASM · WHO</text>
  <rect x="404" y="524" width="212" height="44" rx="22" fill="rgba(0,229,255,0.10)" stroke="#00e5ff" stroke-opacity="0.45" stroke-width="1.5"/>
  <text x="428" y="552" font-family="Segoe UI, Arial, sans-serif" font-size="19" font-weight="600" fill="#7df3ff">46 COUNTRIES</text>
</svg>`);

await sharp(bg)
  .resize(W, H, { fit: 'cover', position: 'centre' })
  .modulate({ brightness: 0.92, saturation: 1.08 })
  .composite([{ input: overlay }])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile('public/og-banner.jpg');

const meta = await sharp('public/og-banner.jpg').metadata();
console.log('og-banner.jpg written:', meta.width + 'x' + meta.height);
