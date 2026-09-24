// Icon regen v6 — buffered stages (resize → extend → resize), because sharp
// reorders chained resize/extend into a portrait canvas when queued.
import sharp from 'sharp';
import fs from 'node:fs';

const MASTER = 'brand/masters/founder-logo-master.png'; // 1536×1024

const corner = await sharp(MASTER).extract({ left: 0, top: 0, width: 24, height: 24 }).raw().toBuffer();
let r = 0, g = 0, b = 0;
for (let i = 0; i < corner.length; i += 3) { r += corner[i]; g += corner[i + 1]; b += corner[i + 2]; }
const n = corner.length / 3;
const bg = { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) };
console.log('extension background:', `rgb(${bg.r},${bg.g},${bg.b})`);

const make = async (target, ratio) => {
  const lockW = Math.round(target * ratio);
  const lockH = Math.round((lockW * 1024) / 1536);
  const padX = Math.round((target - lockW) / 2);
  const padY = Math.round((target - lockH) / 2);
  const stage1 = await sharp(MASTER).resize(lockW, lockH, { fit: 'fill' }).png().toBuffer();
  const stage2 = await sharp(stage1)
    .extend({ top: padY, bottom: target - lockH - padY, left: padX, right: target - lockW - padX, background: bg })
    .png()
    .toBuffer();
  return sharp(stage2).resize(target, target, { fit: 'fill' }).png({ compressionLevel: 9 });
};

for (const [out, s] of [
  ['public/icons/icon-192.png', 192],
  ['public/icons/icon-512.png', 512],
  ['public/icons/icon-1024.png', 1024],
  ['public/icons/apple-touch-icon.png', 180],
  ['public/icons/favicon-48.png', 48],
]) {
  const pipe = await make(s, 0.82);
  await pipe.toFile(out);
  const meta = await sharp(out).metadata();
  console.log(`${out} ${meta.width}×${meta.height} ${(fs.statSync(out).size / 1024).toFixed(0)}KB`);
}

// maskable: lockup at 70% width on solid forest green
const mw = 358, mh = Math.round((mw * 1024) / 1536);
const s1 = await sharp(MASTER).resize(mw, mh, { fit: 'fill' }).png().toBuffer();
const s2 = await sharp(s1)
  .extend({
    top: Math.round((512 - mh) / 2), bottom: 512 - mh - Math.round((512 - mh) / 2),
    left: 77, right: 77,
    background: { r: 7, g: 24, b: 15, alpha: 1 },
  })
  .png()
  .toBuffer();
await sharp(s2).resize(512, 512, { fit: 'fill' }).png({ compressionLevel: 9 }).toFile('public/icons/maskable-512.png');
const mm = await sharp('public/icons/maskable-512.png').metadata();
console.log(`maskable-512 ${mm.width}×${mm.height}`);
