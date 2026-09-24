#!/usr/bin/env python3
"""Generate God-Mode PWA icons for AI Diet Architect.
Black slate · gold #f5c84c ring · cyan #00e5ff arc — consistent with the
app's God Mode design system. Outputs 1024 master + 512/192/180/48 + maskable."""
from PIL import Image, ImageDraw, ImageFont
import math, os

OUT = "/home/z/my-project/public/icons"
os.makedirs(OUT, exist_ok=True)
BLACK = (5, 5, 7, 255)
GOLD = (245, 200, 76, 255)
GOLD_DIM = (245, 200, 76, 90)
CYAN = (0, 229, 255, 255)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

S = 1024
img = Image.new("RGBA", (S, S), BLACK)
d = ImageDraw.Draw(img)

# subtle radial depth (center glow)
glow = Image.new("L", (S, S), 0)
gd = ImageDraw.Draw(glow)
gd.ellipse([S*0.12, S*0.12, S*0.88, S*0.88], fill=26)
img.paste(Image.new("RGBA", (S, S), (245, 200, 76, 255)), (0, 0), glow)
d = ImageDraw.Draw(img)

cx, cy = S/2, S/2

# outer gold ring
r1 = S*0.36
d.ellipse([cx-r1, cy-r1, cx+r1, cy+r1], outline=GOLD, width=int(S*0.028))

# inner thin gold ring
r2 = S*0.295
d.ellipse([cx-r2, cy-r2, cx+r2, cy+r2], outline=GOLD_DIM, width=int(S*0.006))

# cyan progress arc (upper-right, like a ring progress meter)
r3 = S*0.36
bbox = [cx-r3, cy-r3, cx+r3, cy+r3]
w = int(S*0.028)
d.arc(bbox, start=-90, end=-20, fill=CYAN, width=w)
d.arc(bbox, start=-20, end=-4, fill=(0, 229, 255, 120), width=w)

# center "A" in gold
font = ImageFont.truetype(FONT, int(S*0.34))
t = "A"
tb = d.textbbox((0, 0), t, font=font)
tw, th = tb[2]-tb[0], tb[3]-tb[1]
d.text((cx - tw/2 - tb[0], cy - th/2 - tb[1] + S*0.012), t, font=font, fill=GOLD)

# small cyan dot at ring top (activity marker)
dot_r = S*0.022
d.ellipse([cx-dot_r, cy-r1-dot_r, cx+dot_r, cy-r1+dot_r], fill=CYAN)

# maskable variant: same mark inset on full-bleed black (safe zone 80%)
img.save(f"{OUT}/icon-1024.png")
for size, name in [(512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png"), (48, "favicon-48.png")]:
    img.resize((size, size), Image.LANCZOS).save(f"{OUT}/{name}")

# maskable: shrink mark to 72% inside black canvas
mask = Image.new("RGBA", (S, S), BLACK)
mark = img.resize((int(S*0.72), int(S*0.72)), Image.LANCZOS)
mask.paste(mark, (int(S*0.14), int(S*0.14)), mark)
mask.resize((512, 512), Image.LANCZOS).save(f"{OUT}/maskable-512.png")

print("icons written:", os.listdir(OUT))
