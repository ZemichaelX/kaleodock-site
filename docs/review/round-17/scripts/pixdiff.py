"""Round 17: compare before and after screenshots of the same size and Scene.

For each pair it prints the share of pixels that differ (any channel by more than 8) and
the bounding box of the difference, so a moving part (the Focus timer, the Island's
waveform) can be told from a layout change.

Usage: python3 -I pixdiff.py before_dir after_dir [glob]   (glob: *.png by default)
"""
import glob
import os
import sys

from PIL import Image, ImageChops

before, after = sys.argv[1], sys.argv[2]
pat = sys.argv[3] if len(sys.argv) > 3 else "*.png"
for a in sorted(glob.glob(os.path.join(before, pat))):
    name = os.path.basename(a)
    b = os.path.join(after, name)
    if not os.path.exists(b):
        continue
    x, y = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
    if x.size != y.size:
        print(f"{name}: size differs {x.size} {y.size}")
        continue
    d = ImageChops.difference(x, y).convert("L").point(lambda v: 255 if v > 8 else 0)
    box = d.getbbox()
    n = d.histogram()[255]
    share = n / (x.size[0] * x.size[1])
    print(f"{name}: {share:.4%} differ, box {box}")
