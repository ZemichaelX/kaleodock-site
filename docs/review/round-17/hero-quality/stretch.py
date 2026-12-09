import sys, numpy as np
from PIL import Image, ImageDraw
d, W, box, out = sys.argv[1], int(sys.argv[2]), [float(x) for x in sys.argv[3].split(',')], sys.argv[4]
vs = sys.argv[5].split(',') if len(sys.argv) > 5 else ['ref', 'avif_60_420', 'avif_75_444', 'avif_82_444', 'avif_88_444', 'webp_85']
tiles=[]; ref=None
for v in vs:
    im = Image.open(f'{d}/{v}-{W}.png').convert('RGB')
    x0,y0,x1,y1 = [int(b*(im.width if i%2==0 else im.height)) for i,b in enumerate(box)]
    a = np.asarray(im.crop((x0,y0,x1,y1))).astype(np.float32)
    if ref is None: ref = a.mean(axis=(0,1))
    a = np.clip((a - ref) * 8 + 128, 0, 255).astype(np.uint8)
    c = Image.fromarray(a)
    dr = ImageDraw.Draw(c); dr.rectangle((0,0,130,18), fill=(0,0,0)); dr.text((4,3), v, fill=(240,240,240))
    tiles.append(c)
w,h = tiles[0].size; n=len(tiles); cols=3
sheet = Image.new('RGB', (w*cols, h*((n+cols-1)//cols)))
for i,t in enumerate(tiles): sheet.paste(t, ((i%cols)*w, (i//cols)*h))
sheet.save(out, quality=92)
