#!/bin/sh
# Create a Worker Preview without promoting it to production.
set -eu
cd "$(git rev-parse --show-toplevel)"
if [ -n "$(git status --porcelain -- public src wrangler.jsonc)" ]; then
  echo 'Commit game changes before creating a preview.' >&2
  exit 1
fi
sha=$(git rev-parse --short=8 HEAD | cut -c1-8)
if [ -n "${WRANGLER:-}" ]; then
  set -- "$WRANGLER"
else
  set -- npx wrangler
fi
"$@" preview --ignore-base-config --name "pr-$sha" --message "Preview $(git branch --show-current) $sha"
echo "[Play $sha](https://pr-$sha-ski-din-calculator.elombe.workers.dev/play#lesson-welcome)"
