#!/usr/bin/env bash
# Run from candidate/dev-01c in the isolated Chromium test environment.
set -euo pipefail
export OUT="${OUT:?use a new evidence directory}" PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=tests
mkdir -p "$OUT"
TZ=Europe/Warsaw node --test --test-isolation=none dev04e/contract.mjs >"$OUT/contract.log" 2>&1
TZ=Europe/Warsaw node --test --test-isolation=none dev04e/handoff.mjs >"$OUT/after.log" 2>&1
python3 -u dev04e/browser.py >"$OUT/browser.log" 2>&1
bash tests/dev04.sh
python3 -u tests/adr001.py faults layout >"$OUT/adr001-extra.log" 2>&1
echo 'additional ADR-001 OK'
