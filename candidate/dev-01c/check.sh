#!/bin/sh
set -eu
cd "$(dirname "$0")"
source_dir=../../recovery/dev-01b
diff -r "$source_dir/stage-b/public" public
sha256sum -c SHA256SUMS
# Keep the recovered test file intact. Redirect imports to the candidate.
testfile=$(mktemp ./baseline.XXXXXX.mjs)
trap 'rm -f "$testfile"' EXIT
sed -e 's|\.\./stage-b/public/|./public/|g' \
    -e 's|\.\./stage-b/przykladowy|../../recovery/dev-01b/stage-b/przykladowy|g' \
    "$source_dir/tests/stage-b.test.mjs" > "$testfile"
node --test "$testfile"
node --test --test-isolation=none fixtures.test.mjs
python3 offline.py
