# Contact sheet: per surface, six Scenes across; for each Scene the before crop above the after crop.
from PIL import Image, ImageDraw, ImageFont
import os, json
E='/tmp/claude-0/r12/ev'
scenes=['desktop','focus','game','night','code','create']
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15); fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
ratio={}
for tag in ['before','after']:
    try:
        for r in json.load(open(f'{E}/{tag}-on/results.json')): ratio[(tag,r['surface'],r['scene'])]=r['ratio']
    except Exception: pass
surfaces=['hero-widget-1','hero-widget-2','hero-widget-3','hero-qs-panel','compare-widget-1','compare-widget-2','everyday-cc-panel-2','tryit-widget','tryit-panel-1','tryit-panel-2','tryit-panel-3','tryit-cc-panel-3','tryit-edit-panel-2','scene-preview-1']
names={'hero-widget-1':'Hero desktop: System','hero-widget-2':'Hero desktop: Today','hero-widget-3':'Hero desktop: Weather','hero-qs-panel':'Hero dock: Control Center panel','compare-widget-1':'Before and after: widget 1','compare-widget-2':'Before and after: widget 2','everyday-cc-panel-2':'Useful every day: Control Center','tryit-widget':'Try it desk widget (page on Desktop)','tryit-panel-1':'Try it desk: Scene keys panel','tryit-panel-2':'Try it desk: top pill','tryit-panel-3':'Try it desk: dock','tryit-cc-panel-3':'Try it desk (Code): Control Center panel, opened by a click','tryit-edit-panel-2':'Try it desk (Code): edit tray, opened by a click','scene-preview-1':'Scene previews (390): Island pill'}
CW=360
def crop(tag,s,sc):
    p=f'{E}/{tag}-on/{s}-{sc}.png'
    if not os.path.exists(p): return None
    im=Image.open(p).convert('RGB'); w=CW; return im.resize((w,max(1,round(im.height*w/im.width))))
rows=[]
for s in surfaces:
    cells=[]
    for sc in (['code-desk'] if s.startswith(('tryit-cc','tryit-edit')) else scenes):
        b=crop('before',s,sc); a=crop('after',s,sc); cells.append((b,a))
    if all(b is None and a is None for b,a in cells): continue
    h=max((b.height if b else 0)+(a.height if a else 0) for b,a in cells)+44
    row=Image.new('RGB',(len(scenes)*(CW+10)+10,h+30),(232,230,226)); d=ImageDraw.Draw(row); d.text((10,6),names.get(s,s),fill=(20,22,26),font=fb)
    for i,(sc,(b,a)) in enumerate(zip((['code-desk'] if s.startswith(('tryit-cc','tryit-edit')) else scenes),cells)):
        x=10+i*(CW+10); y=30
        for tag,im in (('before',b),('after',a)):
            r=ratio.get((tag,s,sc)); lab=f'{sc} {tag}' + (f'  {r:.2f}:1' if r and r<99 else '')
            col=(170,30,30) if (r and r<4.5) else (20,22,26)
            d.text((x,y),lab,fill=col,font=f); y+=18
            if im: row.paste(im,(x,y)); y+=im.height+4
    rows.append(row)
W=max(r.width for r in rows); H=sum(r.height for r in rows)
g=Image.new('RGB',(W,H),(232,230,226)); y=0
for r in rows: g.paste(r,(0,y)); y+=r.height
g.save(f'{E}/contact-sheet.jpg',quality=82); print(g.size)
