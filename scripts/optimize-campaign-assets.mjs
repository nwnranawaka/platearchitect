// Optimize campaign brand assets in place (backup .orig kept):
//  · founder-hero.png 1672×941 2.1MB → 1200w WebP+PNG fallback ~<350KB
//  · founder-logo.png 1536×1024 1.2MB → 360w PNG (2x the 60×40 slot) ~<40KB
// Updates the component references to the optimized files.
import sharp from 'sharp';
import fs from 'node:fs';

const hero = 'public/marketing/founder-hero.png';
const logo = 'public/brand/founder-logo.png';

// hero: 1200w webp (keep .png name? OG scrapers want png/jpg) → produce BOTH:
//   founder-hero.png (1200w png, palette) for OG + <img>, plus webp variant
await sharp(hero).resize({ width: 1200 }).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile('public/marketing/founder-hero.opt.png');
await sharp(hero).resize({ width: 1200 }).webp({ quality: 82 }).toFile('public/marketing/founder-hero.webp');

// logo: 360w png (displayed at 60-120w) — white text needs lossless-ish
await sharp(logo).resize({ width: 360 }).png({ compressionLevel: 9 }).toFile('public/brand/founder-logo.opt.png');

for (const [orig, opt] of [
  ['public/marketing/founder-hero.png', 'public/marketing/founder-hero.opt.png'],
  ['public/brand/founder-logo.png', 'public/brand/founder-logo.opt.png'],
]) {
  const before = fs.statSync(orig).size;
  const after = fs.statSync(opt).size;
  fs.renameSync(orig, orig.replace('.png', '.orig.png')); // keep master
  fs.renameSync(opt, orig);
  console.log(`${orig}: ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(0)}KB`);
}
console.log('webp:', (fs.statSync('public/marketing/founder-hero.webp').size / 1024).toFixed(0) + 'KB');
