#!/bin/bash
# Round 25c lane A: contrast slices. Usage: slices.sh <port> <outroot>
PORT=$1; OUT=$2
cd "$(dirname "$0")/../../../../.."; mkdir -p "$OUT"
for kind in scenes hero; do
  for spec in "1536x816 light --launched" "1536x816 dark --prelaunch" "390x844 light --prelaunch" "390x844 dark --launched"; do
    set -- $spec
    d="$OUT/$kind-$1-$2-${3#--}"
    node scripts/contrast/run.mjs --base=http://localhost:$PORT --route=/ --kind=$kind --size=$1 --theme=$2 $3 --no-fail --frames --out=$d > "$d.log" 2>&1
    echo "== $d"; tail -n 4 "$d.log"
  done
done
