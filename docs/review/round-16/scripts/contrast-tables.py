"""Round 16: the tables in contrast.md, from the checker's JSON (before and after).

Usage: python3 -I contrast-tables.py before.json after.json > tables.md
"""
import json
import sys

before = json.load(open(sys.argv[1]))
after = json.load(open(sys.argv[2]))


def totals(rows):
    t = sum(r["texts"] for r in rows)
    i = sum(r["icons"] for r in rows)
    dt = sum(r["dockKeysTexts"] for r in rows)
    di = sum(r["dockKeysIcons"] for r in rows)
    f = sum(len(r["fails"]) for r in rows)
    lt = min(rows, key=lambda r: r["minText"])
    li = min(rows, key=lambda r: r["minIcon"])
    dlt = min(rows, key=lambda r: r["minDockKeysText"])
    dli = min(rows, key=lambda r: r["minDockKeysIcon"])
    return dict(n=len(rows), t=t, i=i, dt=dt, di=di, f=f, lt=lt, li=li, dlt=dlt, dli=dli)


def summary(name, rows):
    s = totals(rows)
    return (
        f"| {name} | {s['n']} | {s['t']} | {s['i']} | {s['dt']} | {s['di']} | **{s['f']}** | "
        f"{s['lt']['minText']} ({s['lt']['label']}: {s['lt']['minTextAt']}) | {s['li']['minIcon']} ({s['li']['label']}: {s['li']['minIconAt']}) | "
        f"{s['dlt']['minDockKeysText']} / {s['dli']['minDockKeysIcon']} |"
    )


print("| Run | Configurations | Texts | Glyphs | of which dock + keys texts | dock + keys glyphs | Below | Lowest text | Lowest glyph | Lowest dock + keys (text / glyph) |")
print("|---|---|---|---|---|---|---|---|---|---|")
for tag, data in (("Before", before), ("After", after)):
    for setn, label in (("matrix", "round 15 matrix"), ("sweep", "wallpaper sweep")):
        rows = [r for r in data if r["set"] == setn]
        if rows:
            print(summary(f"{tag}, {label}", rows))
print()

print("### Everything below the bar")
print()
print("| Run | Configuration | Item | Where | Contrast |")
print("|---|---|---|---|---|")
for tag, data in (("Before", before), ("After", after)):
    n = 0
    for r in data:
        for f in r["fails"]:
            n += 1
            print(f"| {tag} | {r['label']} | {f['kind']} \"{f['text']}\" | {f['zone']}, {f['where']} | {f['contrast']} |")
    if not n:
        print(f"| {tag} | none | | | |")
print()

print("### Partly covered items (after): the value of the visible part")
print()
print("Grouped by item over every configuration it appears in: how often, the smallest visible share, the lowest contrast of the visible part.")
print()
print("| Item | Where | Configurations | Smallest visible share | Lowest contrast |")
print("|---|---|---|---|---|")
groups = {}
for r in after:
    for p in r.get("partial", []):
        k = (p["kind"], p["text"], p["zone"], p["where"].strip())
        g = groups.setdefault(k, [0, 1.0, 99.0])
        g[0] += 1
        g[1] = min(g[1], p["visible"])
        g[2] = min(g[2], p["contrast"])
for (kind, text, zone, where), (n, vis, con) in sorted(groups.items(), key=lambda kv: -kv[1][0]):
    print(f"| {kind} \"{text}\" | {zone}, {where} | {n} | {vis} | {con} |")
if not groups:
    print("| none | | | | |")
print()

print("### The wallpaper sweep, after (dock and Scene keys)")
print()
print("| Wallpaper / style | Dock (whole) | Parts | Keys | Texts | Lowest text | Glyphs | Lowest glyph | Below |")
print("|---|---|---|---|---|---|---|---|---|")
for r in after:
    if r["set"] != "sweep":
        continue
    st = r["state"]
    print(
        f"| {r['label'].replace('sweep: ', '')} | {st['dock']} | {st['parts'] or 'one ink'} | {st['keys']} | {r['dockKeysTexts']} | {r['minDockKeysText']} | "
        f"{r['dockKeysIcons']} | {r['minDockKeysIcon']} | {len(r['fails'])} |"
    )
print()

print("### The round 15 matrix, after (full first screen)")
print()
print("| Configuration | Texts | Lowest text | Glyphs | Lowest glyph | Dock + keys lowest (text / glyph) | Below |")
print("|---|---|---|---|---|---|---|")
for r in after:
    if r["set"] != "matrix":
        continue
    print(f"| {r['label']} | {r['texts']} | {r['minText']} ({r['minTextAt']}) | {r['icons']} | {r['minIcon']} | {r['minDockKeysText']} / {r['minDockKeysIcon']} | {len(r['fails'])} |")
