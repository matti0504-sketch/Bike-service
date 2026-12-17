set -eu
export PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=tests
: "${CR_BUILD:?}" "${D1_OLD_ZIP:?}"
out=${OUT:-evidence/dev03r}
mkdir -p "$out"
suite(){
 local name=$1
 shift
 if "$@" >"$out/$name.log" 2>&1;then echo "$name OK";else echo "$name FAIL";tail -9 "$out/$name.log";return 1;fi
}
suite node node --test --test-isolation=none tests/dev03*.test.mjs tests/d1.test.mjs tests/dev02*.test.mjs
(suite marker python3 -u tests/dev03r_browser.py; suite ui python3 -u tests/dev03_browser.py) &
a=$!
(suite d1 python3 -u tests/d1_browser.py; suite storage python3 -u tests/d1_storage.py) &
b=$!
suite m08 python3 -u tests/adr001.py conflict
wait "$a"
wait "$b"
