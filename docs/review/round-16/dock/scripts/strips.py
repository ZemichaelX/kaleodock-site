# Composes the tile shots from tiles.js into labelled strips (JPEG) in docs/review/round-16/dock/.
# python3 -I strips.py
import os, glob
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
TMP = os.path.join(HERE, ".tiles")
OUT = os.path.dirname(HERE)
BG = (236, 233, 226)


def strip(rows, name):
    """rows: [(label, [paths])]"""
    rows = [(l, [Image.open(p).convert("RGB") for p in ps if os.path.exists(p)]) for l, ps in rows]
    rows = [(l, ims) for l, ims in rows if ims]
    if not rows:
        return
    lw = 260
    pad = 16
    h = sum(max(i.height for i in ims) + pad for _, ims in rows) + pad
    w = lw + max(sum(i.width + pad for i in ims) for _, ims in rows) + pad
    can = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(can)
    y = pad
    for label, ims in rows:
        rh = max(i.height for i in ims)
        d.text((pad, y + rh // 2 - 6), label, fill=(30, 32, 36))
        x = lw
        for im in ims:
            can.paste(im, (x, y + (rh - im.height) // 2))
            x += im.width + pad
        y += rh + pad
    can.save(os.path.join(OUT, name), quality=86)
    print("wrote", name, can.size)


P = lambda n: os.path.join(TMP, n)
LEVELS = [100, 82, 64, 22, 8]
for style in ["liquid", "ring", "dots"]:
    rows = []
    for tone in ["light", "dark"]:
        for layout in ["full", "icon"]:
            for ch in [0, 1]:
                rows.append((f"{tone}, {layout}, {'charging' if ch else 'on battery'} (100 82 64 22 8)", [P(f"bat-{style}-{tone}-{layout}-{ch}-{lv}.png") for lv in LEVELS]))
    strip(rows, f"tiles-battery-{style}.jpg")

rows = []
for tone in ["light", "dark"]:
    for layout in ["full", "icon"]:
        rows.append((f"Wi-Fi {tone}, {layout} (strong weak connecting off)", [P(f"wifi-{tone}-{layout}-{w}.png") for w in ["strong", "weak", "connecting", "off"]]))
strip(rows, "tiles-wifi.jpg")

rows = []
for tone in ["light", "dark"]:
    for layout in ["full", "icon"]:
        for out in ["speakers", "headphones"]:
            rows.append((f"Sound {tone}, {layout}, {out} (playing idle muted)", [P(f"sound-{tone}-{layout}-{out}-{s}.png") for s in ["playing", "idle", "muted"]]))
strip(rows, "tiles-sound.jpg")

import json
for tag in ["liquid", "ring", "reduced"]:
    meta = P(f"drag-{tag}.json")
    if not os.path.exists(meta):
        continue
    c = json.load(open(meta))["clip"]
    for i in range(1, 7):
        f = P(f"drag-{tag}-{i}.png")
        if os.path.exists(f):
            im = Image.open(f).convert("RGB")
            box = tuple(int(v) for v in (c["x"], c["y"], c["x"] + c["w"], c["y"] + c["h"]))
            im.crop(box).resize((int(c["w"] * 1.5), int(c["h"] * 1.5))).save(P(f"dragc-{tag}-{i}.png"))
labels = "picked up | mid-drag, moving right | +90 ms | +200 ms | +400 ms | +900 ms"
strip([
    (f"Liquid: {labels}", [P(f"dragc-liquid-{i}.png") for i in range(1, 7)]),
    ("Ring (never sloshes)", [P(f"dragc-ring-{i}.png") for i in range(1, 7)]),
    ("Liquid, reduced motion (level)", [P(f"dragc-reduced-{i}.png") for i in range(1, 7)]),
], "battery-drag-frames.jpg")

strip([("Clock light, full", [P("clock-light-full.png")]), ("Clock dark, full", [P("clock-dark-full.png")]), ("Clock compact (below 1280)", [P("clock-dark-compact.png")])], "tiles-clock.jpg")
