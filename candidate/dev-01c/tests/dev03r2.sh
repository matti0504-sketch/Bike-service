#!/usr/bin/env bash
# Run with CR_BUILD, RB_BUILD and D1_OLD_ZIP as described in README.
set -eu
export OUT="${OUT:-evidence/dev03r2}" PYTHONPATH=tests PYTHONDONTWRITEBYTECODE=1
mkdir -p "$OUT"
run(){
  local name=$1
  shift
  if "$@" >"$OUT/$name.log" 2>&1;then echo "$name OK";else echo "$name FAIL";tail -10 "$OUT/$name.log";return 1;fi
}
(
  run qa06 python3 -u tests/dev03r2_browser.py
  run marker python3 -u tests/dev03r_browser.py
  run worker python3 -u tests/worker4.py
  run offline python3 -u offline.py
) &
extra=$!
result=0
bash tests/dev03.sh || result=1
wait "$extra" || result=1
exit "$result"
