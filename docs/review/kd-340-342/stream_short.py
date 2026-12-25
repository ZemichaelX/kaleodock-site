# Run: python3 -I stream_short.py 0.39 1606 1444 stream-short.png  (then encode.mjs stream-short.png stream hero-1536 1280,1536,1920,2560,3072)
# KD-340: Stream's short hero. The round 32b plain background (its edge sliver filled from the rows
# around it) with the Lime discs from the round 23 hero 1920 render, scaled down, in the open box.
import sys, numpy as np
import os
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))

from PIL import Image, ImageFilter
ROOT = os.path.join(REPO, "design") + "/"
K = float(sys.argv[1]) if len(sys.argv) > 1 else 0.39      # render px -> 2x canvas px
FX = float(sys.argv[2]) if len(sys.argv) > 2 else 1606     # front disc's left edge on the canvas
FY = float(sys.argv[3]) if len(sys.argv) > 3 else 1444     # front disc's foot on the canvas
out = sys.argv[4] if len(sys.argv) > 4 else "stream-short.png"
bg = np.asarray(Image.open(ROOT + "wallpapers-round-32b/hero short/Stream - 01 - Lime discs - hero short.jpg").convert("RGB")).astype(np.float32)
H, W, _ = bg.shape
# 1. The edge sliver: rows 1060..1400 from x 2700 are refilled per column from the rows just above
#    and below (linear), then blurred and feathered in, so the dark gradient carries on.
y0, y1, x0 = 1040, 1420, 2660
top = bg[y0 - 20:y0].mean(axis=0); bot = bg[y1:y1 + 20].mean(axis=0)
t = np.linspace(0, 1, y1 - y0)[:, None, None]
fill = (1 - t) * top[None] + t * bot[None]
patch = bg.copy(); patch[y0:y1] = fill
patch_img = Image.fromarray(np.clip(patch, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(24))
patch = np.asarray(patch_img).astype(np.float32)
m = np.zeros((H, W), np.float32); m[y0 + 30:y1 - 30, x0 + 60:] = 1
m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(40))).astype(np.float32)[..., None] / 255
bg = bg * (1 - m) + patch * m
Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).save(out.replace(".png", "-bg.png"))
# 2. The discs: the render's region x 1880..3840, y 1160..2160 (front disc's left edge at x 1980,
#    its foot at y 2080), scaled by K.
src = Image.open(ROOT + "wallpapers-round-23/hero 1920/Stream - 01 - Lime discs - hero 1920.jpg").convert("RGB")
sx0, sy0, sx1, sy1 = 1880, 1160, 3840, 2160
layer = src.crop((sx0, sy0, sx1, sy1)).resize((round((sx1 - sx0) * K), round((sy1 - sy0) * K)), Image.LANCZOS)
lw, lh = layer.size
lx = round(FX - (1980 - sx0) * K); ly = round(FY - (2080 - sy0) * K)
L = np.asarray(layer).astype(np.float32)
# Its mask: feathered at the left, top and bottom, and the row's far end fading over its last 22%.
a = np.ones((lh, lw), np.float32)
xs = np.arange(lw)[None, :] / lw; ys = np.arange(lh)[:, None] / lh
a *= np.clip(xs / 0.06, 0, 1) * np.clip((1 - xs) / 0.22, 0, 1) ** 1.5
a *= np.clip(ys / 0.12, 0, 1) * np.clip((1 - ys) / 0.10, 0, 1)
# The render's backdrop takes the plain background's tone: the layer's low frequencies (a wide blur)
# are swapped for the background's, so only the discs (and their light) carry over.
region = bg[ly:ly + lh, lx:lx + lw]
blur = lambda x, r: np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
# The backdrop's tone from the layer with its bright discs held down (a min filter, then a blur).
lowL = blur(np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.MinFilter(31))).astype(np.float32), 60)
lowB = blur(region, 60)
L = np.clip(L - lowL + lowB, 0, 255)
# KD-354: left of the front disc's centre only the disc itself is kept (its outline in the render: centre
# x 2215, y 1655, radii 225 and 425), so the blurred half disc in front of it and the clear pane's upright
# edge behind it drop out; on the plain background that edge showed as a straight line.
sx = sx0 + np.arange(lw)[None, :] / K; sy = sy0 + np.arange(lh)[:, None] / K
r = np.sqrt(((sx - 2215) / 225) ** 2 + ((sy - 1655) / 425) ** 2)
inside = np.clip((1.07 - r) / 0.05, 0, 1)
a = a * np.where(sx >= 2215, 1.0, inside)
a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
bg[ly:ly + lh, lx:lx + lw] = region * (1 - a[..., None]) + L * a[..., None]
Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).save(out)
print("layer", lx, ly, lw, lh, "in 1536 px:", lx / 2, ly / 2, (lx + lw) / 2, (ly + lh) / 2)
