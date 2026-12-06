#!/bin/sh
set -eu
root=$(pwd)
workspace=$(mktemp -d "$root/.consumer.XXXXXXXX")
trap 'rm -rf "$workspace"' EXIT
pnpm run build
pnpm pack --pack-destination "$workspace" >/dev/null
cp tests/consumer/* svelte.config.js "$workspace/"
cd "$workspace"
if [ "${1:-}" = minimum ]; then
	# Vite 6 and plugin 5 support this compiler. Install them together so the
	# production build uses the same Svelte version as the browser runtime.
	minimum=$(node -p "require('../package.json').peerDependencies.svelte.replace('^', '')")
	npm install --ignore-scripts --no-audit --no-fund --no-save --package-lock=false \
		./*.tgz "svelte@$minimum" vite@6.4.6 @sveltejs/vite-plugin-svelte@5.1.1
else
	# The current peer and tools resolve from the repository lockfile.
	npm install --offline --ignore-scripts --legacy-peer-deps --no-audit --no-fund --no-save --package-lock=false ./*.tgz
fi
export PATH="$workspace/node_modules/.bin:$root/node_modules/.bin:$PATH"
node -p "'Testing packed consumer with Svelte ' + require('svelte/package.json').version"
svelte-check --tsconfig tsconfig.json --fail-on-warnings
vite build
playwright test
