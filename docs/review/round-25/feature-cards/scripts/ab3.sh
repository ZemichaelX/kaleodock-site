#!/bin/bash
# Same build, two injections, interleaved. Args: RUNS W H where; env INJ_A, INJ_B.
WT=/home/user/kaleodock-site/.claude/worktrees/agent-a3a5d9ad0fbc4bb11
export NODE_PATH=/opt/node22/lib/node_modules
for r in $(seq 1 $1); do
  echo "[A $r] $(cd $WT && INJECT="$INJ_A" node /tmp/claude-0/r25cards/longtask.js 3419 $2 $3 $4 | head -1)"
  echo "[B $r] $(cd $WT && INJECT="$INJ_B" node /tmp/claude-0/r25cards/longtask.js 3419 $2 $3 $4 | head -1)"
done
