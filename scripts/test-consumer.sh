#!/bin/sh
set -eu
root=$(pwd)
workspace=$(mktemp -d "$root/.consumer.XXXXXXXX")
trap 'rm -rf "$workspace"' EXIT
pnpm run build
pnpm pack --pack-destination "$workspace" >/dev/null
cp tests/consumer/* "$workspace/"
cd "$workspace"
# Install the actual archive. The peer and test tools resolve from the root lockfile.
npm install --offline --ignore-scripts --legacy-peer-deps --no-audit --no-fund --no-save --package-lock=false ./*.tgz
export PATH="$root/node_modules/.bin:$PATH"
svelte-check --tsconfig tsconfig.json --fail-on-warnings
vite build
playwright test
