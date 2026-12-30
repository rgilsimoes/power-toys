#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
upstream="${1:-https://github.com/pingdotgg/t3code.git}"
baseline=b5cff56b142c293773c1f131d432457871703b21

if [[ "$(node --version)" != v26.15.1 ]]; then
  printf 'Use Node 26.15.1, the version pinned by this T3 Code build.\n' >&2
  exit 1
fi
command -v vp >/dev/null
command -v zip >/dev/null

mkdir -p "$repo_dir/dist"
scratch_dir="$(mktemp -d "$repo_dir/dist/.frontend-build.XXXXXX")"
trap 'rm -rf "$scratch_dir"' EXIT
checkout="$scratch_dir/t3code"
git init --quiet "$checkout"
git -C "$checkout" fetch --quiet --depth=1 "$upstream" "$baseline"
git -C "$checkout" checkout --quiet --detach "$baseline"
git -C "$checkout" apply --whitespace=error-all "$repo_dir/patches/power-toys.patch"
cp -R "$repo_dir/src/." "$checkout"

(
  cd "$checkout"
  vp install --frozen-lockfile
  node "$repo_dir/scripts/brand-frontend.mjs"
  for build_variable in ${!VITE_@}; do
    unset "$build_variable"
  done
  unset VERCEL_URL VERCEL_ENV T3CODE_BUILT_DEV
  export T3CODE_WEB_SOURCEMAP=0 MIMALLOC_ALLOW_THP=0
  cd apps/web
  ../../node_modules/.bin/vp build
)

bundle=power-toys-frontend
mv "$checkout/apps/web/dist" "$scratch_dir/$bundle"
cp "$repo_dir/LICENSE.upstream" "$scratch_dir/$bundle/LICENSE.upstream"
cp "$repo_dir/docs/INSTALL.md" "$scratch_dir/$bundle/README.md"
test -s "$scratch_dir/$bundle/index.html"
test -s "$scratch_dir/$bundle/third-party-licenses.json"
(
  cd "$scratch_dir"
  zip -q -r "$bundle.zip" "$bundle"
  zip -T "$bundle.zip"
)
mv -f "$scratch_dir/$bundle.zip" "$repo_dir/dist/$bundle.zip"
printf 'Built %s\n' "$repo_dir/dist/$bundle.zip"
