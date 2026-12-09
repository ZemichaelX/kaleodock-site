# summarize.py OUTDIR PORT -> per case, frames before 6.4 s (the phones' Scene loop starts at about 7 s):
# headline flash, nav flash (wordmark or link under 3:1 on its glass over the wall), logo collapsed (under 60 degrees).
import json, sys, os
out, port = sys.argv[1], sys.argv[2]
print(f"{'case':38} {'headline':>8} {'nav':>5} {'logo':>5} {'nav min contrast':>17} {'min fan':>8}")
for z in ['1440x900', '1920x1080', '390x844']:
    for s, k in [('light', ''), ('dark', ''), ('light', '-pick'), ('dark', '-pick')]:
        d = f"{out}/m{port}-{s}-{z}{k}/probe.json"
        if not os.path.exists(d): continue
        p = [r for r in json.load(open(d)) if r['t'] < 6400]
        seen = [r for r in p if r.get('nav') and r['nav']['op'] > 0.05]
        cr = [min(r['nav']['word'] or 99, r['nav']['link'] or 99) for r in seen if r['nav']['link'] or r['nav']['word']]
        fans = [r['fan'] for r in seen if r.get('fan') is not None]
        label = f"{z} {s} system, {'saved pick' if k else 'default Scene'}"
        print(f"{label:38} {sum(1 for r in p if r.get('flash')):>8} {sum(1 for r in p if r.get('navFlash')):>5} {sum(1 for r in p if r.get('logoFlash')):>5} {min(cr) if cr else '-':>17} {min(fans) if fans else '-':>8}")
