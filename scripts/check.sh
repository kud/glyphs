#!/bin/sh
# The checks that must pass before a PR: generated files in sync with the
# JSON sources, typecheck, tests. Runs from a fresh clone, every check runs
# even after a failure, and the exit status is non-zero if any failed.
# The build and the demo stay in CI: they are slower and add nothing here.

cd "$(dirname "$0")/.." || exit 1

failed=""

run() {
  label=$1
  shift
  echo "==> $label"
  if ! "$@"; then
    failed="$failed $label"
  fi
}

if [ ! -d node_modules ]; then
  run install npm ci --no-audit --no-fund
fi

run generated node scripts/generate.mjs --check
run typecheck npm run --silent typecheck
run test npm test --silent

if [ -n "$failed" ]; then
  echo "check.sh failed:$failed"
  exit 1
fi
echo "check.sh passed"
