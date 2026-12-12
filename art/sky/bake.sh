#!/usr/bin/env bash
set -euo pipefail
source_dir="$(cd "$(dirname "$0")" && pwd)"
output="${1:-"$source_dir/../../public/cinema"}"
mkdir -p "$output"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
if [[ -z "${WEBP_PREFIX:-}" ]]; then
  if command -v brew >/dev/null; then
    WEBP_PREFIX="$(brew --prefix webp)"
  else
    WEBP_PREFIX=/usr
  fi
fi
"${CXX:-c++}" -std=c++17 -O3 -ffast-math -Wall -Wextra -Wpedantic -pthread \
  -I"$WEBP_PREFIX/include" "$source_dir/sky.cpp" -L"$WEBP_PREFIX/lib" -lwebp -o "$scratch/bake"
(cd "$scratch" && ./bake)
cp "$scratch"/sky-{alps,forest}.webp "$output/"
