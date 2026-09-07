#!/usr/bin/env python3
"""post-cinema.py — convert 4K-grade PNG masters to web-optimized JPEG (q84)."""
import os
from PIL import Image

SRC = '/home/z/my-project/public/cinema'
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.png'):
        continue
    src = os.path.join(SRC, f)
    dst = src[:-4] + '.jpg'
    im = Image.open(src).convert('RGB')
    im.save(dst, 'JPEG', quality=84, optimize=True, progressive=True)
    png_kb = os.path.getsize(src) // 1024
    jpg_kb = os.path.getsize(dst) // 1024
    print(f'{f}: {png_kb}KB -> {jpg_kb}KB ({im.size[0]}x{im.size[1]})')
    os.remove(src)
print('done')
