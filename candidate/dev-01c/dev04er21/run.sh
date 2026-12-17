#!/usr/bin/env bash
# Execute from candidate/dev-01c. No installation, no cloud or physical device.
set -euo pipefail
export PYTHONPATH=tests PYTHONDONTWRITEBYTECODE=1
root=$PWD
out=${OUT:?}
mkdir -p "$out"
out=$(cd "$out"; pwd)
lab=${MF:-$root/dev04er21}
(
 cd "$lab"
 node -e "for(const [v,w] of [[process.version,'v24.22.3'],[require('miniflare/package.json').version,'4.20260730.0'],[require('workerd/package.json').version,'1.20260730.1']]){if(v!==w)throw Error('version');console.log(v)}"
 ./node_modules/.bin/workerd --version
 sha256sum package*.json node_modules/@cloudflare/workerd-linux-64/bin/workerd
) > "$out/runtime.log"
run(){
  local name=$1
  shift
  "$@" >"$out/$name.log" 2>&1 || { echo "$name FAIL"; return 1; }
  echo "$name PASS"
}
(
 cd "$lab"
 run original node "$root/dev04er2/test.mjs"
 run preflight node "$root/dev04er2/preflight.mjs" --d1
 if node "$root/dev04er2/preflight.mjs" --d1 --source-flag >"$out/flag.log" 2>&1;then
   echo 'flag accepted'
 else
   grep -qi 'No such compatibility flag.*fetch_redirect_error' "$out/flag.log" || exit 1
   echo 'flag unsupported BLOCKED'
 fi
 run r09 node "$root/evidence/dev04er2fix/workerd.mjs"
 run transition node "$root/dev04er21/test.mjs"
)
if [[ ${1:-} == --node ]];then exit 0;fi
: "${CR_BUILD:?}" "${RB_BUILD:?}"
run rb1 python3 -u dev04er21/browser.py
run restart env R2_TEST=1 python3 -u dev04e/browser.py
run worker python3 -u tests/worker4.py
run catalogue python3 -u tests/dev03r2_browser.py
run offline python3 -u offline.py
run handoff env TZ=Europe/Warsaw node --test --test-isolation=none dev04e/handoff.mjs
