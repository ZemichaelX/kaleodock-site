#!/bin/bash
# matrix.sh PORT (frames and probe logs go to $OUTDIR, default /tmp/first-paint) -> one summary line per case (default Scene and a saved pick, light and dark, 3 sizes)
P=$1; HERE=$(cd "$(dirname "$0")/.." && pwd); mkdir -p "${OUTDIR:=/tmp/first-paint}"; cd "$OUTDIR"
for Z in 1440x900 1920x1080 390x844; do
  for C in "light|" "dark|" "light|game/red-blades" "dark|desktop/glass-sunrise"; do
    S=${C%%|*}; K=${C#*|}
    D=m$P-$S-$Z${K:+-pick}; rm -rf $D
    R=$(PORT=$P SCHEME=$S SIZE=$Z PICK=$K OUT=$D timeout 400 node "$HERE/firstframes.js" 2>&1 | tail -1)
    echo "$R" > $D/result.json
    echo "$P $S $Z pick=${K:-none} :: $(echo "$R" | python3 -I -c 'import json,sys;d=json.load(sys.stdin)["summary"];f=d["firstVisibleHeadline"];print("first visible",f and (f["t"],f["ink"],f["wall"]),"| flash frames",d["flashFrames"],d["firstFlash"] and (d["firstFlash"]["t"],d["lastFlash"]["t"]),"| fade frames",d["fadeFrames"],"| ink changes",[(c["t"],c["ink"],c["wall"],c.get("fade")) for c in d["inkChanges"]])' 2>&1 | tail -1)"
  done
done
