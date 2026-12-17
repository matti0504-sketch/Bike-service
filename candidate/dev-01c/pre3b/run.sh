#!/usr/bin/env bash
# From candidate/dev-01c of the approved R2.1 baseline with this evidence overlay.
set -euo pipefail
export PYTHONPATH=tests PYTHONDONTWRITEBYTECODE=1
: "${MF:?absolute Miniflare lab path}" "${RB_BUILD:?}" "${CR_BUILD:?}" "${OUT:?new absolute directory}"
test ! -e "$OUT"
mkdir -p "$OUT"
root=$PWD
sha256sum --quiet -c pre3b/artifacts.sha256
test "$(node -v)" = v24.22.3
test "$(npm -v)" = 11.19.1
cmp dev04er21/package-lock.json "$MF/package-lock.json"
(cd "$MF"; tail -3 "$root/evidence/dev04er21/runtime.log" | sha256sum -c -)
bash dev04er21/run.sh --node | tee "$OUT/node.log"
(cd "$MF"; node "$root/pre3b/migration.mjs") >"$OUT/migration.log" 2>&1
(cd "$MF"; node "$root/pre3b/stop-test.mjs") >"$OUT/stop.log" 2>&1
python3 pre3b/compare.py >"$OUT/compare.log"
python3 pre3b/guard.py --self-test >"$OUT/guard.log"
python3 -u dev04er21/browser.py >"$OUT/rb1.log" 2>&1
R2_TEST=1 python3 -u dev04e/browser.py >"$OUT/restart.log" 2>&1
python3 -u pre3b/browser.py >"$OUT/full-cycle.log" 2>&1
echo 'Local suite completed. Inspect flag.log separately. Remote STOP.'
