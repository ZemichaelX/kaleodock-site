# Round 25 (tone): before/after full-page screenshots compared.
# python3 -I shotdiff.py <before dir> <after dir> <out dir>
# For each page: the share of pixels that changed by more than 24 (of 255) in any channel,
# the rows where they are, and a side-by-side image of the first changed band (before left).
import os
import sys

import numpy as np
from PIL import Image

bdir, adir, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
for name in sorted(os.listdir(adir)):
    if not name.endswith(".png") or not os.path.exists(os.path.join(bdir, name)):
        continue
    a = np.asarray(Image.open(os.path.join(adir, name)).convert("RGB")).astype(int)
    b = np.asarray(Image.open(os.path.join(bdir, name)).convert("RGB")).astype(int)
    h = min(a.shape[0], b.shape[0])
    w = min(a.shape[1], b.shape[1])
    d = np.abs(a[:h, :w] - b[:h, :w]).max(axis=2) > 24
    share = d.mean() * 100
    rows = np.where(d.any(axis=1))[0]
    bands = []
    if len(rows):
        start = prev = rows[0]
        for r in rows[1:]:
            if r - prev > 40:
                bands.append((start, prev))
                start = r
            prev = r
        bands.append((start, prev))
    print(f"{name:34} {share:6.2f}% changed, height {b.shape[0]} -> {a.shape[0]}, bands {[(int(x), int(y)) for x, y in bands[:6]]}")
    if bands:
        y0 = max(0, bands[0][0] - 40)
        y1 = min(h, max(bands[0][1] + 40, y0 + 200), y0 + 900)
        side = np.concatenate([b[y0:y1, :w], np.full((y1 - y0, 8, 3), 255 // 2), a[y0:y1, :w]], axis=1)
        Image.fromarray(side.astype("uint8")).save(os.path.join(out, name.replace(".png", "-diff.png")))
