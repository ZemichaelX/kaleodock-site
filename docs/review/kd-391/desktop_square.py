# KD-391: square crops (hero-1280, 2560 x 2560, 768 to 1279 wide) for the Desktop picture, Four petals
# by day and at night, like the Scenes': the petals smaller, in the one room clear in every tablet view
# (a column at x 0.74 to 0.843 from y 0.625 to 0.745, above the dock; below y 0.70 a strip to its
# left, where their caustics fall). The 16:10 crop they had put the petals under the chips, the form
# and the weather card on tablets (the 16:10 crop's petals are 31% of a square wide, their foot at y 0.87).
# Run: python3 -I desktop_square.py light|dark out.png  (then ../kd-340-342/encode.mjs out.png four-petals-<v> hero-1280 768,1024,1280,1920,2560)
import os, sys, numpy as np
from PIL import Image
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
v, out = sys.argv[1], sys.argv[2]
N = 2560
src = np.asarray(Image.open(os.path.join(REPO, f"public/wallpapers/desktop/four-petals-{v}/hero-1440-2880.jpg")).convert("RGB")).astype(np.float32)
H, W, _ = src.shape  # 1800 x 2880

def fblur(x, r):
    """A float blur (three box passes, close to a Gaussian of radius r) along the first two axes."""
    k = max(1, int(round(r * 0.9)))
    for ax in (0, 1):
        for _ in range(3):
            c = np.cumsum(np.pad(x, [(k + 1, k) if i == ax else (0, 0) for i in range(x.ndim)], mode="edge"), axis=ax)
            x = (np.take(c, range(2 * k + 1, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax] - 2 * k - 1), axis=ax)) / (2 * k + 1)
    return x

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def oval(cx, cy, rx, ry, edge=0.08):
    r = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    return np.clip((1.0 - r) / edge, 0, 1)
# The four petals in the 16:10 crop (2880 x 1800), each an oval round its outline.
petals = np.maximum.reduce([oval(1660, 1232, 130, 152), oval(1868, 1236, 112, 160), oval(1640, 1436, 152, 110), oval(1915, 1440, 124, 118)])
# Their shadow and caustics on the floor, left of and under them.
floor = np.clip((yy - 1440) / 40, 0, 1) * np.clip((1780 - yy) / 60, 0, 1) * np.clip((xx - 450) / 200, 0, 1) * np.clip((2400 - xx) / 120, 0, 1)

# 1. The background: the wall and floor are one smooth sweep, so they are rebuilt as a smooth field from
#    everything outside a generous mask round the petals, their glow, shadow and caustics (a very wide
#    fill), with the picture's own fine grain on top. Filling the hole from its edge left bits of the
#    petals' rims and their colour in it.
big = np.maximum.reduce([oval(1660, 1232, 130 * 1.6, 152 * 1.6, 0.3), oval(1868, 1236, 112 * 1.6, 160 * 1.6, 0.3), oval(1640, 1436, 152 * 1.6, 110 * 1.6, 0.3), oval(1915, 1440, 124 * 1.6, 118 * 1.6, 0.3)])
caust = np.clip((yy - 1380) / 60, 0, 1) * np.clip((xx - 300) / 200, 0, 1) * np.clip((2600 - xx) / 200, 0, 1)
hole = np.clip(np.maximum(big, caust) * 1.5, 0, 1)
keep = (1 - hole)[..., None]
small = lambda a, f: np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((W // f, H // f), Image.BILINEAR)).astype(np.float32)
# At an eighth of the size for speed: the field is smooth anyway.
f8 = 8
ks = small(src * keep, f8); kk = small(keep.repeat(3, 2) * 255, f8) / 255
field = fblur(ks, 40) / np.maximum(fblur(kk, 40), 1e-4)
field = np.asarray(Image.fromarray(np.clip(field, 0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32)
grain = src - fblur(src, 3)
grain = np.clip(grain, -6, 6) * keep  # the picture's fine grain where it is clean
bg = field + grain
# 2. The square: x 540 to 2340 of it, the wall (rows to the petals' foot, 1555) down to the new foot
#    (y 0.744) and the floor below it drawn out to the bottom, so the petals stand on the floor.
FOOT = 1555
x0, x1 = 540, 2340
foot = round(0.744 * N)
def rows(a, h):
    return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((N, h), Image.LANCZOS)).astype(np.float32)
sq = np.concatenate([rows(bg[:FOOT, x0:x1], foot), rows(bg[FOOT:, x0:x1], N - foot)], axis=0)
seam = fblur(sq[foot - 16:foot + 16], 4); sq[foot - 16:foot + 16] = seam

# 3. The petals with their shadow and caustics, K of their size, centre x 0.79, foot at y 0.744.
K = 0.45
sx0, sy0, sx1, sy1 = 1300, 950, 2300, 1790
lw, lh = round((sx1 - sx0) * K), round((sy1 - sy0) * K)
def sub(a):
    return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((lw, lh), Image.LANCZOS)).astype(np.float32)
L = sub(src[sy0:sy1, sx0:sx1])
lp = np.asarray(Image.fromarray((petals[sy0:sy1, sx0:sx1] * 255).astype(np.uint8)).resize((lw, lh), Image.LANCZOS)).astype(np.float32) / 255
lf = np.asarray(Image.fromarray((floor[sy0:sy1, sx0:sx1] * 255).astype(np.uint8)).resize((lw, lh), Image.LANCZOS)).astype(np.float32) / 255
lx = round(0.79 * N - (1765 - sx0) * K); ly = round(foot - (FOOT - sy0) * K)
reg = sq[ly:ly + lh, lx:lx + lw]
# KD-393: the layer's backdrop is the smooth wall field of step 1, built from everything round a
# generous mask (the petals, their join, glow and caustics all left out), so subtracting it leaves the
# petals and their light whole. Estimated from the layer itself round four ovals that ended inside
# the petals' outlines, it took the petals' own dark parts at their join: the join came out as a hole
# of wall, washed white and blue, and the green petal's outline went soft.
F = sub(field[sy0:sy1, sx0:sx1])
Lt = np.clip(L - F + fblur(reg, 20), 0, 255)
# Carried over generously: round every petal and their join (on the wall the result is the new wall).
hull = np.maximum.reduce([oval(1660, 1232, 130 * 1.3, 152 * 1.3, 0.25), oval(1868, 1236, 112 * 1.3, 160 * 1.3, 0.25), oval(1640, 1436, 152 * 1.3, 110 * 1.3, 0.25), oval(1915, 1440, 124 * 1.3, 118 * 1.3, 0.25), oval(1770, 1340, 140, 140, 0.25)])
lp = np.asarray(Image.fromarray((hull[sy0:sy1, sx0:sx1] * 255).astype(np.uint8)).resize((lw, lh), Image.LANCZOS)).astype(np.float32) / 255
# Their light on the floor and the wall (the warm glow and the caustics) is carried over through one soft
# oval round the group, so it fades out on every side with no edge, corner or rim (KD-393: a mask with
# straight ramps left a block of warm light with a straight top in Dark, and a rim round the petals).
GX, GY, GRX, GRY = 1790, 1500, 520, 300
gr2 = ((xx - GX) / GRX) ** 2 + ((yy - GY) / GRY) ** 2
glow = np.clip((np.exp(-2.5 * gr2) - np.exp(-2.5)) / (1 - np.exp(-2.5)), 0, 1)
lf = np.asarray(Image.fromarray((glow[sy0:sy1, sx0:sx1] * 255).astype(np.uint8)).resize((lw, lh), Image.LANCZOS)).astype(np.float32) / 255
a = np.maximum(lp, lf * 0.95)
a = fblur(a[..., None].repeat(3, 2), 2)
sq[ly:ly + lh, lx:lx + lw] = reg * (1 - a) + Lt * a
Image.fromarray(np.clip(sq, 0, 255).astype(np.uint8)).save(out)
print(v, "petals in file: x", round((lx + (1495 - sx0) * K) / N, 3), "to", round((lx + (2040 - sx0) * K) / N, 3), "y", round((ly + (1060 - sy0) * K) / N, 3), "to", round(foot / N, 3))
