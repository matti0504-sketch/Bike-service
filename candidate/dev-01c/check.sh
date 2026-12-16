#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS.CR3B
export PYTHONDONTWRITEBYTECODE=1
work=$(mktemp -d)
python3 build_local_139_1.py "$work/a.zip"
python3 build_local_139_1.py "$work/b.zip"
cmp "$work/a.zip" "$work/b.zip"
export CR_BUILD="$work/public"
python3 -m zipfile -e "$work/a.zip" "$CR_BUILD"
if [ "${1:-}" = "ADR-001" ]; then
    exec python3 -u tests/adr001.py
fi
if [ "${1:-}" = "CR3A" ]; then
    exec python3 -u tests/recovery_3a.py
fi
for test in local_history_browser local_service_core browser_i18n cr_integration; do
    python3 -u "tests/$test.py"
done
