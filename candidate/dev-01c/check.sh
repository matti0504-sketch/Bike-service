#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS.DEV02BR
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
if [ "${1:-}" = ADR-002 ]; then
    python3 rollback/build.py "$work/r.zip"
    export RB_BUILD="$work/rb"
    python3 -m zipfile -e "$work/r.zip" "$RB_BUILD"
    exec python3 -u rollback/test.py
fi
if [ "${1:-}" = CR4 ] || [ "${1:-}" = CR4A ] || [ "${1:-}" = CR4B ]; then
    exec bash tests/run4.sh node worker4 notice_bridge notice_calendar offline storage_browser adr001 local_service_core mount cr_integration local_history_browser browser_i18n catalog4 views4 channels4
fi
for test in local_history_browser local_service_core browser_i18n cr_integration; do
    python3 -u "tests/$test.py"
done
