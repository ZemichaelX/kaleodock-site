# Subject (sculpture) bounding box of a wallpaper file, normalised 0..1: python3 -I subject.py <files...>
# Each pixel is scored by its colour distance from a heavily blurred copy of the image (what stands
# out from the smooth backdrop) plus local contrast; the box holds the pixels above the 97th
# percentile score, after a small opening so specks and grain drop out. Prints JSON.
import sys, json
import numpy as np
from PIL import Image, ImageFilter
out = {}
for f in sys.argv[1:]:
    im = Image.open(f).convert("RGB")
    W = 240
    im = im.resize((W, max(1, round(im.height * W / im.width))), Image.LANCZOS)
    a = np.asarray(im, dtype=np.float32)
    bg = np.asarray(im.filter(ImageFilter.GaussianBlur(28)), dtype=np.float32)
    med = np.median(a.reshape(-1, 3), axis=0)
    d = np.sqrt(((a - bg) ** 2).sum(-1)) + 0.6 * np.sqrt(((a - med) ** 2).sum(-1))
    g = np.asarray(im.convert("L").filter(ImageFilter.FIND_EDGES), dtype=np.float32)
    s = d + 0.8 * g
    m = s > np.percentile(s, 93)
    mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5))
    m = np.asarray(mi) > 0
    ys, xs = np.nonzero(m)
    if not len(xs):
        out[f] = None; continue
    # trim 2% tails so stray highlights don't stretch the box
    x0, x1 = np.percentile(xs, [2, 98]); y0, y1 = np.percentile(ys, [2, 98])
    h, w = m.shape
    out[f] = [round(x0 / w, 3), round(y0 / h, 3), round((x1 + 1) / w, 3), round((y1 + 1) / h, 3)]
print(json.dumps(out, indent=1))
