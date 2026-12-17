#!/usr/bin/env bash
# Run from candidate/dev-01c with extracted application and RB1 builds.
set -eu
: "${CR_BUILD:?}" "${RB_BUILD:?}" "${D1_OLD_ZIP:?}"
export PYTHONPATH=tests PYTHONDONTWRITEBYTECODE=1
out=${OUT:-evidence/dev04}
mkdir -p "$out"
run(){
 local name=$1
 shift
 if "$@" >"$out/$name.log" 2>&1;then echo "$name OK";else echo "$name FAIL";tail -9 "$out/$name.log" | cut -c1-180;touch "$out/$name.failed";fi
}
run node node --test --test-isolation=none fixtures.test.mjs tests/*.test.mjs tests/service_history.mjs
(
 run hidden python3 -u tests/dev04_hidden.py
 run worker4 python3 -u tests/worker4.py
 run adr002 python3 -u rollback/test.py
) &
one=$!
(
 run dev04 python3 -u tests/dev04_browser.py
 run dev03r2 python3 -u tests/dev03r2_browser.py
 run d1_browser python3 -u tests/d1_browser.py
 run d1_storage python3 -u tests/d1_storage.py
) &
two=$!
(
 run notice_bridge python3 -u tests/notice_bridge.py
 run calendar python3 -u tests/notice_bridge.py calendar
 run channels4 python3 -u tests/channels4.py
 run offline python3 -u offline.py
) &
three=$!
run adr001 python3 -u tests/adr001.py recovery auth transfer conflict
wait "$one"
wait "$two"
wait "$three"
! compgen -G "$out/*.failed" >/dev/null
