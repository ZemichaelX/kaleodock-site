# Contact sheet: python3 sheet.py <dir> <size> <out> [names...]
import sys, glob, os
from PIL import Image, ImageDraw
d, size, out = sys.argv[1:4]
names = sys.argv[4:]
files = [f for f in sorted(glob.glob(f"{d}/*-{size}.*")) if not names or any(n in os.path.basename(f) for n in names)]
ims = [Image.open(f).convert("RGB") for f in files]
w = 700 if not size.startswith("390") else 260
ims = [i.resize((w, int(i.height * w / i.width))) for i in ims]
cols = 3 if w == 700 else 6
rows = (len(ims) + cols - 1) // cols
hh = max(i.height for i in ims) + 20
c = Image.new("RGB", (cols * (w + 8), rows * hh), (40, 40, 40))
dr = ImageDraw.Draw(c)
for k, (f, i) in enumerate(zip(files, ims)):
    x, y = (k % cols) * (w + 8), (k // cols) * hh
    c.paste(i, (x, y + 18)); dr.text((x + 4, y + 3), os.path.basename(f), fill=(255, 255, 0))
c.save(out)
