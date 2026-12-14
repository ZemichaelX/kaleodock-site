#!/bin/bash
# Interleaved A/B: base (INJECT_BEFORE) then this worktree (INJECT_AFTER), N runs. Args: RUNS W H where
WT=/home/user/kaleodock-site/.claude/worktrees/agent-a3a5d9ad0fbc4bb11
export NODE_PATH=/opt/node22/lib/node_modules
for r in $(seq 1 $1); do
  /tmp/claude-0/r25cards/serve.sh /tmp/claude-0/r25cards/base > /dev/null
  echo "[before $r] $(cd $WT && INJECT="$INJECT_BEFORE" node /tmp/claude-0/r25cards/longtask.js 3419 $2 $3 $4 | head -1)"
  /tmp/claude-0/r25cards/serve.sh $WT > /dev/null
  echo "[after  $r] $(cd $WT && INJECT="$INJECT_AFTER" node /tmp/claude-0/r25cards/longtask.js 3419 $2 $3 $4 | head -1)"
done
