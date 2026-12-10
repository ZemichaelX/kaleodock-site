# Round 24b: per screencast frame, the headline's text against the wallpaper right behind it.
# Text luminance: the extreme pixels inside the headline box (the side farther from the
# wallpaper). Wallpaper luminance: the median of thin strips just above and below the box.
# A frame FAILS when text and wallpaper have the same tone (both above or both below the mid
# grey, relative luminance 0.18) and their contrast is under 3:1: text on a wallpaper of its
# own tone. Usage: python3 -I inkflip.py OUT
import json, sys
from PIL import Image
out = sys.argv[1]
meta = json.load(open(f"{out}/meta.json"))
def lin(v):
    v /= 255
    return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
LUT = [lin(i) for i in range(256)]
def lum(px):
    r, g, b = px
    return 0.2126 * LUT[r] + 0.7152 * LUT[g] + 0.0722 * LUT[b]
def cr(a, b):
    a, b = max(a, b), min(a, b)
    return (a + 0.05) / (b + 0.05)
rows = []
for f in meta["frames"]:
    im = Image.open(f"{out}/frames/f{f['i']:04d}.jpg").convert("RGB")
    res = {"i": f["i"], "step": f["step"]}
    for name in ("head", "sub"):
        bx = meta["boxes"].get(name)
        if not bx: continue
        x0, y0, x1, y1 = bx
        x1 = min(x1, x0 + 700)
        box = sorted(lum(im.getpixel((x, y))) for x in range(x0, x1, 3) for y in range(y0, y1, 2))
        strip = sorted(lum(im.getpixel((x, y))) for x in range(x0, x1, 4) for y in list(range(max(0, y0 - 14), y0 - 4, 2)) + list(range(y1 + 4, y1 + 14, 2)))
        bg = strip[len(strip) // 2]
        lo, hi = box[int(len(box) * 0.02)], box[int(len(box) * 0.98)]
        text = lo if abs(lo - bg) > abs(hi - bg) else hi
        same = (text > 0.18) == (bg > 0.18)
        c = cr(text, bg)
        res[name] = {"text": round(text, 3), "bg": round(bg, 3), "cr": round(c, 2), "fail": same and c < 3}
    rows.append(res)
fails = [r for r in rows if any(r.get(k, {}).get("fail") for k in ("head", "sub"))]
by = {}
for r in rows:
    s = by.setdefault(r["step"], {"frames": 0, "fails": 0, "min_cr": 99})
    s["frames"] += 1
    s["fails"] += 1 if r in fails else 0
    s["min_cr"] = min(s["min_cr"], *(r[k]["cr"] for k in ("head", "sub") if k in r))
json.dump(rows, open(f"{out}/rows.json", "w"))
print(json.dumps({"mode": meta["mode"], "glass": meta["glass"], "frames": len(rows), "failing_frames": len(fails), "by_step": by, "first_fails": [{"i": r["i"], "step": r["step"], **{k: r[k] for k in ("head", "sub") if k in r}} for r in fails[:6]]}))
