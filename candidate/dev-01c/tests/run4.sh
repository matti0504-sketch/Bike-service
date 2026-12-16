#!/bin/bash
set -eu
: "${CR_BUILD:?Extract build first}"
export PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=tests CAPTURE=1
mkdir -p evidence
run_suite(){
    local name=$1
    shift
    if "$@" > "evidence/$name.log" 2>&1; then echo "$name OK"; else echo "$name FAIL"; return 1; fi
}
for name in "$@"; do
 case "$name" in
 notice_calendar) run_suite notice_calendar python3 -u tests/notice_bridge.py calendar ;;
 node) run_suite node node --test --test-isolation=none fixtures.test.mjs tests/*.test.mjs tests/service_history.mjs ;;
 offline) run_suite offline python3 offline.py ;;
 mount) run_suite mount python3 -u -c 'from recovery_3a import *
with sync_playwright() as pw: mount(launch(pw))' ;;
 adr001) run_suite adr001 python3 -u tests/adr001.py recovery auth faults layout ;;
 *) run_suite "$name" python3 -u "tests/$name.py" ;;
 esac
done
