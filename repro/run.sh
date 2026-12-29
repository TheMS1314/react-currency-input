#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d "$PWD/run.XXXXXX")
git clone -q "${1:-https://github.com/meetalbert/react-currency-input.git}" "$work/base"
cd "$work"
git -C base checkout -q --detach 97236937611853af44f734668541d23d6b5c0f93
cp ../bench.js .
cp base/package.json .
if [[ -n "${DEPS:-}" ]]; then
  ln -s "$DEPS" node_modules
else
  cp ../package-lock.json .
  npm ci --ignore-scripts --legacy-peer-deps --no-audit --no-fund
fi
cp -R base fixed
cp -R base roundOnly
git -C fixed apply "$PWD/../fix.patch"
# Isolate the formatting change suggested in upstream PR 69.
sed -i '/initialValue = Number(initialValue).toLocaleString/,/^            })/c\            initialValue = Number(initialValue).toFixed(props.precision);' roundOnly/src/index.js
for dir in base fixed roundOnly; do
  (cd "$dir" && ../node_modules/.bin/babel src --out-dir lib)
done
cp fixed/test/numerals.spec.js base/test/
for loc in en_US fa_IR ar_EG bn_BD sv_SE my_MM; do
  export LC_ALL=$loc.UTF-8 BABEL_DISABLE_CACHE=1
  node bench.js "${loc/_/-}" >>results.jsonl
  for dir in base fixed; do
    (cd "$dir" && ../node_modules/.bin/mocha --compilers js:babel-register) > "$dir-$loc.log" 2>&1 || test "$dir" = base
    grep -E 'passing|failing' "$dir-$loc.log"
  done
done
python3 ../verify.py results.jsonl
cp ../append.js .
LC_ALL=en_US.UTF-8 node append.js >append.jsonl
cat append.jsonl
