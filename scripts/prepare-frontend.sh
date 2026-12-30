#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
checkout="$1"
upstream="${2:-https://github.com/pingdotgg/t3code.git}"
baseline=b5cff56b142c293773c1f131d432457871703b21

git init --quiet "$checkout"
git -C "$checkout" fetch --quiet --depth=1 "$upstream" "$baseline"
git -C "$checkout" checkout --quiet --detach "$baseline"
git -C "$checkout" apply --whitespace=error-all "$repo_dir/patches/power-toys.patch"
