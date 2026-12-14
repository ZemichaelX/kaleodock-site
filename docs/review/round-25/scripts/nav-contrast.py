# Round 25: contrast of the nav's active pill from a screenshot (nav-active.js).
# python3 -I nav-contrast.py <png> <padX> <padY> <w> <h>
# The pill sits at (padX, padY, w, h) in the image. Text: the darkest/lightest ink pixels
# inside the pill against the pill's fill (its most common colour). Pill: the pill's fill
# just inside its edge and the edge ring itself, each against the glass just outside it.
import sys
from collections import Counter
from PIL import Image

img = Image.open(sys.argv[1]).convert("RGB")
px, py, w, h = (int(v) for v in sys.argv[2:6])


def lum(c):
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = c
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


inside = [img.getpixel((x, y)) for x in range(px + 4, px + w - 4) for y in range(py + 4, py + h - 4)]
fill = Counter(inside).most_common(1)[0][0]
text = max(inside, key=lambda c: abs(lum(c) - lum(fill)))
outside = Counter([img.getpixel((x, py + h // 2)) for x in range(0, max(1, px - 3))] + [img.getpixel((x, py + h // 2)) for x in range(px + w + 3, img.width)]).most_common(1)[0][0]
edge = [img.getpixel((px, y)) for y in range(py + 6, py + h - 6)] + [img.getpixel((px + w - 1, y)) for y in range(py + 6, py + h - 6)]
edge_c = max(edge, key=lambda c: abs(lum(c) - lum(outside)))
print(f"text {ratio(text, fill):.2f}:1, edge vs glass {ratio(edge_c, outside):.2f}:1, fill vs glass {ratio(fill, outside):.2f}:1")
