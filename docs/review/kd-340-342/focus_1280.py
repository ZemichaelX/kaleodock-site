# Run: python3 -I focus_1280.py 0.28 0.803 0.716 focus-1280.png  (then encode.mjs focus-1280.png focus hero-1280 768,1024,1280,1920,2560)
# KD-342: Focus's 1280 crop (2560 square). Its stones are filled out of the floor, and smaller stones
# from the round 23 hero 1920 render stand in the pocket clear of the form, the widgets and the hint.
import sys, numpy as np
import os
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))

from PIL import Image, ImageFilter
D = os.path.join(REPO, "design") + "/"
K = float(sys.argv[1]); CX = float(sys.argv[2]); FOOT = float(sys.argv[3]); out = sys.argv[4]
bg = np.asarray(Image.open(D + "wallpapers-round-30/round-30b/hero 1280/Focus - 01 - Sage stones - hero 1280.jpg").convert("RGB")).astype(np.float32)
H, W, _ = bg.shape
blur = lambda x, r: np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
# 1. The old stones and their caustics (x 0.33..0.62, y 0.49..0.71): a Coons fill from the edges of the box.
x0, x1, y0, y1 = int(0.31 * W), int(0.64 * W), int(0.47 * H), int(0.73 * H)
edge = blur(bg, 6)
L_, R_ = edge[y0:y1, x0][:, None], edge[y0:y1, x1][:, None]
T_, B_ = edge[y0, x0:x1][None], edge[y1, x0:x1][None]
u = np.linspace(0, 1, x1 - x0)[None, :, None]; v = np.linspace(0, 1, y1 - y0)[:, None, None]
c00, c10, c01, c11 = edge[y0, x0], edge[y0, x1], edge[y1, x0], edge[y1, x1]
# Top to bottom only: the light rays from the left fade out at the box instead of being drawn across it.
fill = (1 - v) * blur(bg, 30)[y0, x0:x1][None] + v * blur(bg, 30)[y1, x0:x1][None]
patched = bg.copy(); patched[y0:y1, x0:x1] = fill
# Grain like the rest of the floor, so the fill isn't smoother than its surroundings.
rng = np.random.default_rng(7); patched[y0:y1, x0:x1] += rng.normal(0, 1.2, fill.shape)
m = np.zeros((H, W), np.float32); m[y0 + 40:y1 - 40, x0 + 40:x1 - 40] = 1
m = blur(m * 255, 36)[..., None] / 255 if m.ndim == 3 else (blur(np.repeat((m * 255)[..., None], 3, 2), 36) / 255)
bg = bg * (1 - m) + patched * m
Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).save(out.replace(".png", "-bg.png"))
# 2. The stones from the 1920 render: region x 2140..3300, y 1200..2060 (stones' centre x 2720, foot y 1960).
src = Image.open(D + "wallpapers-round-23/hero 1920/Focus - 01 - Sage stones - hero 1920.jpg").convert("RGB")
sx0, sy0, sx1, sy1 = 2140, 1200, 3300, 2060
layer = src.crop((sx0, sy0, sx1, sy1)).resize((round((sx1 - sx0) * K), round((sy1 - sy0) * K)), Image.LANCZOS)
lw, lh = layer.size
lx = round(CX * W - (2720 - sx0) * K); ly = round(FOOT * H - (1960 - sy0) * K)
Lr = np.asarray(layer).astype(np.float32)
region = bg[ly:ly + lh, lx:lx + lw]
lowL = blur(np.asarray(Image.fromarray(Lr.astype(np.uint8)).filter(ImageFilter.MaxFilter(15))).astype(np.float32), 50)
lowB = blur(region, 50)
Lr = np.clip(Lr - lowL + lowB, 0, 255)
a = np.ones((lh, lw), np.float32)
xs = np.arange(lw)[None, :] / lw; ys = np.arange(lh)[:, None] / lh
a *= np.clip(xs / 0.12, 0, 1) * np.clip((1 - xs) / 0.12, 0, 1) * np.clip(ys / 0.15, 0, 1) * np.clip((1 - ys) / 0.12, 0, 1)
a = blur(np.repeat((a * 255)[..., None], 3, 2), 4) / 255
bg[ly:ly + lh, lx:lx + lw] = region * (1 - a) + Lr * a
Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).save(out)
print("layer in file:", round(lx / W, 3), round(ly / H, 3), round((lx + lw) / W, 3), round((ly + lh) / H, 3))
