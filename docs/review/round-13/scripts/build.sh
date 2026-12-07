# build.sh <dir> <port> [loops url]: build the main repo's HEAD in <dir> and serve it on <port>.
D=$1; P=$2; U=${3:-}
H=${REV:-$(git -C /home/user/kaleodock-site rev-parse HEAD)}
[ -d $D ] || git clone -q /home/user/kaleodock-site $D
cd $D && git fetch -q /home/user/kaleodock-site HEAD 2>/dev/null; git fetch -q origin 2>/dev/null
for p in $(ps aux | grep -E "next-server|next start" | grep -v grep | awk '{print $2}'); do [ "$(readlink /proc/$p/cwd)" = $D ] && kill $p; done
git checkout -q --detach $H && { [ -d node_modules ] || cp -al /tmp/claude-0/kd-after/node_modules node_modules; } && rm -rf .next && NEXT_PUBLIC_LOOPS_FORM_URL=$U npx next build > $D.build.log 2>&1 || { tail -30 $D.build.log; exit 1; }
(nohup npx next start -p $P > $D.srv.log 2>&1 &); sleep 4; curl -s -o /dev/null -w "built $H on $P (loops: ${U:-none}) %{http_code}\n" localhost:$P/
