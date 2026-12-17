#!/usr/bin/env bash
set -eu
: "${CR_BUILD:?}" "${RB_BUILD:?}" "${D1_OLD_ZIP:?}"
export PYTHONPATH=tests PYTHONDONTWRITEBYTECODE=1
out=${OUT:-evidence/dev03}
mkdir -p "$out"
suite(){
 local name=$1
 shift
 if "$@" >"$out/$name.log" 2>&1;then echo "$name OK";else echo "$name FAIL";tail -9 "$out/$name.log";return 1;fi
}
suite node node --test --test-isolation=none fixtures.test.mjs tests/*.test.mjs tests/service_history.mjs
suite dev03 python3 -u tests/dev03_browser.py &
ui=$!
suite adr001 python3 -u tests/adr001.py recovery auth faults layout transfer conflict &
adr=$!
(
 suite d1_browser python3 -u tests/d1_browser.py
 suite d1_storage python3 -u tests/d1_storage.py
 suite adr002 python3 -u rollback/test.py
) &
d1=$!
suite catalog4 python3 -u tests/catalog4.py
suite electric python3 -u tests/dev02_electric.py
suite channels4 python3 -u tests/channels4.py
suite notice_bridge python3 -u tests/notice_bridge.py
suite calendar python3 -u tests/notice_bridge.py calendar
wait "$ui"
wait "$adr"
wait "$d1"
