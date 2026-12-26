# Square crops (hero-1280, 2560 x 2560, 768 to 1279 wide) for Stream and Chill, like Focus's: the
# sculpture smaller, in the one room clear in every view from 768x1024 to 1279x820 (before and after
# launch): a column at x 0.74 to 0.843 from y 0.625 to 0.745 (right of the chips on upright tablets,
# under the widgets on landscape ones, above the dock), and below y 0.70 a strip to its left.
# Both are mirrored, so the sculpture's far side runs into that strip.
# Run: python3 -I square.py stream|chill out.png  (then encode.mjs out.png <scene> hero-1280 768,1024,1280,1920,2560)
import os, sys, numpy as np
from PIL import Image, ImageFilter, ImageOps
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
D = os.path.join(REPO, "design") + "/"
scene, out = sys.argv[1], sys.argv[2]
N = 2560
blur = lambda x, r: np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
def fblur(x, r):
    """A float blur (three box passes, close to a Gaussian of radius r) along the first two axes."""
    k = max(1, int(round(r * 0.9)))
    for ax in (0, 1):
        for _ in range(3):
            c = np.cumsum(np.pad(x, [(k + 1, k) if i == ax else (0, 0) for i in range(x.ndim)], mode="edge"), axis=ax)
            x = (np.take(c, range(2 * k + 1, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax] - 2 * k - 1), axis=ax)) / (2 * k + 1)
    return x

if scene == "stream":
    # The background: round 32b's plain short hero, a square from its left and middle (no discs there).
    src_bg = Image.open(D + "wallpapers-round-32b/hero short/Stream - 01 - Lime discs - hero short.jpg").convert("RGB")
    bg_img = src_bg.crop((300, 0, 300 + 1664, 1664)).resize((N, N), Image.LANCZOS)
    render = D + "wallpapers-round-23/hero 1920/Stream - 01 - Lime discs - hero 1920.jpg"
    region = (1880, 1160, 3840, 2160)      # the discs in the render
    ref = (2215, 2080)                      # the front disc's centre and foot
    K = 0.215                               # render px -> square px (front disc 0.072 of the square tall)
    target = (0.840 - 225 * 0.215 / N, 0.744)   # the front disc's centre x and foot y, after mirroring
    ellipse = (2216, 1657, 234, 425)        # the front disc's outline: past it, the half disc and the pane drop out
else:
    # The background: the render left of the stones (x 0 to 2160), mirrored, so the window light comes from the left.
    render = D + "wallpapers-round-23/hero 1920/Chill - 01 - Apricot glass - hero 1920.jpg"
    # The floor starts at row 1860 of the render, far below where the stones stand here, so the wall
    # (rows 0 to 1860) takes the square down to just above the stones' foot and the floor below it is
    # drawn out to the bottom: the stones stand on the floor.
    full = Image.open(render).convert("RGB")
    horizon = round(0.744 * N - (1975 - 1860) * 0.325)
    wall = full.crop((0, 0, 2160, 1860)).resize((N, horizon), Image.LANCZOS)
    floor = full.crop((0, 1860, 2160, 2160)).resize((N, N - horizon), Image.LANCZOS)
    bg_img = Image.new("RGB", (N, N)); bg_img.paste(wall, (0, 0)); bg_img.paste(floor, (0, horizon))
    # The seam softened over a few rows.
    seam = np.asarray(bg_img).astype(np.float32)
    band = blur(seam[horizon - 12:horizon + 12], 4); seam[horizon - 12:horizon + 12] = band
    bg_img = ImageOps.mirror(Image.fromarray(np.clip(seam, 0, 255).astype(np.uint8)))
    region = (2220, 1280, 3300, 2080)      # the stone and the sphere
    ref = (2620, 1975)                      # the big stone's centre and foot
    K = 0.325                               # big stone 0.088 of the square wide
    target = (0.840 - 0.044, 0.744)
    ellipse = None

bg = np.asarray(bg_img).astype(np.float32)
src = Image.open(render).convert("RGB")
sx0, sy0, sx1, sy1 = region
layer = src.crop(region).resize((round((sx1 - sx0) * K), round((sy1 - sy0) * K)), Image.LANCZOS)
lw, lh = layer.size
L = np.asarray(layer).astype(np.float32)
a = np.ones((lh, lw), np.float32)
xs = np.arange(lw)[None, :] / lw; ys = np.arange(lh)[:, None] / lh
if scene == "stream":
    # The row's far end fades into the dark (over its last 22%); the top and bottom feathered. KD-354: no
    # feather at the front end: it was straight and crossed the front disc's rim (render x 1880 to 1998,
    # the rim from 1980), cutting the half lens inside it; the outline below is the front end's only edge.
    a *= np.clip((1 - xs) / 0.22, 0, 1) ** 1.5 * np.clip(ys / 0.12, 0, 1) * np.clip((1 - ys) / 0.10, 0, 1)
else:
    a *= np.clip(xs / 0.10, 0, 1) * np.clip((1 - xs) / 0.10, 0, 1) * np.clip(ys / 0.15, 0, 1) * np.clip((1 - ys) / 0.12, 0, 1)
if scene == "chill":
    # Only the stones and their light on the floor: the big stone's and the sphere's outlines in the
    # render (centres 2654,1670 and 3056,1830) and the band of light under them. The render's sunbeams
    # and the window's shadow on the wall behind them stay out (they showed as a lighter box).
    sx = sx0 + np.arange(lw)[None, :] / K; sy = sy0 + np.arange(lh)[:, None] / K
    def oval(cx, cy, rx, ry):
        r = np.sqrt(((sx - cx) / rx) ** 2 + ((sy - cy) / ry) ** 2)
        return np.clip((1.0 - r) / 0.06, 0, 1)
    floor = np.clip((sy - 1930) / 20, 0, 1) * np.clip((2060 - sy) / 40, 0, 1) * np.clip((sx - 2280) / 60, 0, 1) * np.clip((3260 - sx) / 60, 0, 1)
    a *= np.maximum.reduce([oval(2654, 1670, 372, 330), oval(3056, 1830, 192, 186), floor])
    # KD-364: where the render's own wall is, out to the stones' outlines (a little inside them too).
    stones = np.maximum(oval(2654, 1670, 372 * 1.03, 330 * 1.03), oval(3056, 1830, 192 * 1.03, 186 * 1.03)) > 0
if ellipse:
    cx, cy, rx, ry = ellipse
    sx = sx0 + np.arange(lw)[None, :] / K; sy = sy0 + np.arange(lh)[:, None] / K
    r = np.sqrt(((sx - cx) / rx) ** 2 + ((sy - cy) / ry) ** 2)
    a *= np.where(sx >= cx, 1.0, np.clip((1.02 - r) / 0.04, 0, 1))
    # KD-354: and the blurred half lens in front of the disc goes whole, its slice over the disc too: inside its
    # own right outline (in the render an arc reaching x 2043 at y 1700: centre 1890, 1690, radii 153 and 400)
    # nothing is kept, so the disc's left side ends on that curve, softly, not on a straight cut.
    rh = np.sqrt(((sx - 1890) / 153) ** 2 + ((sy - 1690) / 400) ** 2)
    a = a * np.clip((rh - 1.0) / 0.12, 0, 1)
# Mirror the layer and its mask; the reference point mirrors with them.
L = L[:, ::-1]; a = a[:, ::-1]
rx_l = lw - 1 - (ref[0] - sx0) * K; ry_l = (ref[1] - sy0) * K
lx = round(target[0] * N - rx_l); ly = round(target[1] * N - ry_l)
reg = bg[ly:ly + lh, lx:lx + lw]
# The render's backdrop takes the background's tone, so only the sculpture and its light carry over.
if scene == "stream":
    lowL = blur(np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.MinFilter(31))).astype(np.float32), 50)
else:
    # KD-364: the render's backdrop from its wall alone (the stones left out, the gap filled from the wall
    # around them), so the sunlit wall inside the ovals' feather comes out as the new background. Taken
    # from the darkest of the stones' surroundings (a min filter), it came out lighter: a pale rim.
    w = (~stones[:, ::-1]).astype(np.float32)[..., None]
    lowL = fblur(L * w, 50) / np.maximum(fblur(w, 50), 1e-3)
L = np.clip(L - lowL + blur(reg, 50), 0, 255)
a = blur(np.repeat((a * 255)[..., None], 3, 2), 3) / 255
bg[ly:ly + lh, lx:lx + lw] = reg * (1 - a) + L * a
Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).save(out)
Image.fromarray(np.asarray(bg_img)).save(out.replace(".png", "-bg.png"))
print(scene, "layer in file:", round(lx / N, 3), round(ly / N, 3), round((lx + lw) / N, 3), round((ly + lh) / N, 3))
