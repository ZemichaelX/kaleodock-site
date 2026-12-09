#!/bin/bash
# matrix.sh PORT [SCHEMES] [CPUS] -> one line per run: the lowest nav text contrast while scrolling
# from the top through the Scenes section (scrollprobe.js + analyze.py). Frames are deleted after
# analysis; each run keeps its numbers (rows.json) and its worst frames' nav (*-worst.jpg).
P=$1; SCHEMES=${2:-"dark light"}; CPUS=${3:-"1 4"}
HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "${OUTDIR:=/tmp/navscroll}"; cd "$OUTDIR"
for S in $SCHEMES; do for Z in 1440x900 1920x1080 390x844; do for C in $CPUS; do
  D=$P-$S-$Z-cpu$C
  PORT=$P SCHEME=$S SIZE=$Z CPU=$C OUT=$D timeout 600 node "$HERE/scrollprobe.js" > /dev/null 2>&1
  echo "$P $S $Z cpu$C :: $(python3 -I "$HERE/analyze.py" $D 2>&1 | tail -1)"
  rm -rf $D/frames
done; done; done
