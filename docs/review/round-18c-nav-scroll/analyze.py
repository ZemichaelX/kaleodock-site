# analyze.py DIR -> per frame: each nav text item's colour (the page's log nearest before the frame)
# against the median of the actual pixels in 4px strips just above and below its box, inside the
# nav. Prints the lowest contrast per item kind and where, and saves a crop strip of the worst frames.
import json, sys, glob
from PIL import Image
import numpy as np
d = sys.argv[1]
meta = json.load(open(d + '/meta.json')); log = json.load(open(d + '/log.json'))
lin = lambda v: np.where(v <= 0.03928, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
def L(rgb):
    a = lin(np.asarray(rgb, float) / 255)
    return float(0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2])
def col(s):
    import re
    v = [float(x) for x in re.findall(r'[\d.]+', s)]
    return v[:3] if not s.startswith('color(') else [x * 255 for x in v[:3]]
rows = []
logs = sorted(log, key=lambda r: r['t'])
for f in meta['frames']:
    # The page's state for this frame: the last log at or before the frame's paint time.
    prior = [r for r in logs if r['t'] <= f['t'] + 4]
    if not prior: continue
    r = prior[-1]
    if not r['items'] or not r['nav']: continue
    im = Image.open(f"{d}/frames/f{f['i']:04d}.jpg").convert('RGB')
    k = im.size[0] / meta['vw']
    a = np.asarray(im)
    ny0, ny1 = r['nav'][1] * k, r['nav'][3] * k
    for it in r['items']:
        if not it['r']: continue
        x0, y0, x1, y1 = [v * k for v in it['r']]
        top = a[int(max(ny0 + 2, y0 - 6 * k)):int(max(ny0 + 2, y0 - 2 * k)), int(x0):int(x1)]
        bot = a[int(min(ny1 - 2, y1 + 2 * k)):int(min(ny1 - 2, y1 + 6 * k)), int(x0):int(x1)]
        px = np.concatenate([top.reshape(-1, 3), bot.reshape(-1, 3)]) if top.size or bot.size else None
        if px is None or not len(px): continue
        bg = np.median(px, axis=0)
        lb = L(bg)
        # The text as painted: the glyph cores, the pixels in the box furthest from the background
        # (the brightest or darkest 1%, whichever side is further). Taken from the frame itself, so
        # the colour and the background are always the same frame (the page's log can be a frame
        # off around a change; its colour is kept as cr_dom for reference).
        box = a[int(y0):int(y1), int(x0):int(x1)].reshape(-1, 3).astype(float)
        if not len(box): continue
        lum = np.array([L(c) for c in box[:: max(1, len(box) // 1500)]])
        hi, lo = np.percentile(lum, 99), np.percentile(lum, 1)
        lt = hi if abs(hi - lb) > abs(lo - lb) else lo
        cr = (max(lt, lb) + 0.05) / (min(lt, lb) + 0.05)
        ld = L(col(it['c']))
        cr_dom = (max(ld, lb) + 0.05) / (min(ld, lb) + 0.05)
        rows.append({'frame': f['i'], 'y': r['y'], 'kind': 'wordmark' if it['k'] == 'wordmark' else 'menu' if it['k'] == 'menu' else 'link', 'item': it['k'], 'cr': round(cr, 2), 'cr_dom': round(cr_dom, 2), 'text': it['c'], 'bg': [int(v) for v in bg], 'over': r['over'], 'box': [int(x0), int(y0), int(x1), int(y1)], 'nav': r['nav']})
out = {'frames': len(meta['frames']), 'measured': len({x['frame'] for x in rows}), 'maxY': max((x['y'] for x in rows), default=0), 'end': meta['end']}
for kind in ('wordmark', 'link', 'menu'):
    ks = [x for x in rows if x['kind'] == kind]
    if not ks: continue
    w = min(ks, key=lambda x: x['cr'])
    out[kind] = {'min': w['cr'], 'at_y': w['y'], 'item': w['item'], 'text': w['text'], 'bg': w['bg'], 'frames_under_4.5': len({x['frame'] for x in ks if x['cr'] < 4.5}), 'frames_under_3': len({x['frame'] for x in ks if x['cr'] < 3})}
allmin = min(rows, key=lambda x: x['cr']) if rows else None
out['lowest'] = allmin and {k: allmin[k] for k in ('cr', 'cr_dom', 'y', 'item', 'text', 'bg', 'over')}
json.dump(rows, open(d + '/rows.json', 'w'))
# The worst frames' nav, for eyes.
worst = sorted({x['frame']: x for x in sorted(rows, key=lambda x: -x['cr'])}.values(), key=lambda x: x['cr'])[:4]
if worst:
    crops = []
    for x in worst:
        im = Image.open(f"{d}/frames/f{x['frame']:04d}.jpg").convert('RGB'); k = im.size[0] / meta['vw']
        nb = x['nav']
        crops.append(im.crop((0, int(max(0, nb[1] * k - 8)), im.size[0], int(nb[3] * k + 8))))
    W = max(c.width for c in crops); s = Image.new('RGB', (W, sum(c.height + 4 for c in crops)), (255, 0, 255)); yy = 0
    for c in crops: s.paste(c, (0, yy)); yy += c.height + 4
    s.save(d + '-worst.jpg', quality=90)
print(json.dumps(out))
