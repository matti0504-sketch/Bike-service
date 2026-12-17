#!/usr/bin/env bash
# From candidate/dev-01c. MF points at the local installation root.
set -euo pipefail
out=${OUT:?}
mkdir -p "$out"
python3 dev04er2/verify_export.py --file dev04er2/active.mjs --sha256 4a3cf656d1ffd44d602ddc82b89a6655ed7ff8a4ec309c09004a6536e6806587 >"$out/gate.log"
node dev04er2/before.mjs >"$out/before.log"
dir=$PWD
(cd "${MF:?}"; node "$dir/dev04er2/preflight.mjs" --d1) >"$out/d1.log"
(cd "$MF"; node "$dir/dev04er2/test.mjs") >"$out/ordered.log"
R2_TEST=1 python3 -u dev04e/browser.py >"$out/reservation.log"
