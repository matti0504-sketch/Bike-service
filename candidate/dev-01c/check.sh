#!/bin/sh
set -eu
cd "$(dirname "$0")"
source_dir=../../recovery/dev-01b
diff -r -x history-projection.mjs -x migration-local.mjs -x storage-local.mjs "$source_dir/stage-b/public" public
sha256sum -c SHA256SUMS
grep -v "  check.sh$" SHA256SUMS.CR1 | sha256sum -c -
sha256sum -c SHA256SUMS.CR2
# Keep the recovered test file intact. Redirect imports to the candidate.
testfile=$(mktemp ./baseline.XXXXXX.mjs)
trap 'rm -f "$testfile"' EXIT
sed -e 's|\.\./stage-b/public/|./public/|g' \
    -e 's|\.\./stage-b/przykladowy|../../recovery/dev-01b/stage-b/przykladowy|g' \
    "$source_dir/tests/stage-b.test.mjs" > "$testfile"
node --test "$testfile"
node --test --test-isolation=none fixtures.test.mjs
node --test --test-isolation=none tests/service_history.mjs
python3 offline.py
node --test --test-isolation=none tests/migration.test.mjs
python3 tests/storage_browser.py
