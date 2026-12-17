#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${FP_LAB:?use absolute path to the separate npm ci directory}"
out=${OUT:-$(mktemp -d)}
mkdir -p "$out"
echo "$out"
one=$(mktemp -d)
two=$(mktemp -d)
{
 uname -sm
 node -v
 npm -v
 npm ls --prefix "$FP_LAB" miniflare workerd
 "$FP_LAB"/node_modules/.bin/workerd --version
 for f in fp/*.mjs fp/guard.js; do node --check "$f"; done
 python3 fp/build.py "$one"
 python3 fp/build.py "$two"
 for f in worker-lab.mjs worker.diff;do cmp "$one/$f" "$two/$f";cmp "fp/$f" "$two/$f";done
 sha256sum fp/{package-lock.json,worker-lab.mjs,worker.diff} dev04er2/{worker.mjs,migration.sql}
} | tee "$out/runtime.log"
for test in migration test redirect;do
 node "fp/$test.mjs" 2>&1 | tee "$out/$test.log"
done
