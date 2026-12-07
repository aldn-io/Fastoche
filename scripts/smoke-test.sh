#!/usr/bin/env bash
# Runs an image and checks that it serves the game, as CI does before pushing it.
#   scripts/smoke-test.sh <image> [commit]
# With a commit, /version must report that image and that commit.
set -euo pipefail

image=${1:?usage: scripts/smoke-test.sh <image> [commit]}
commit=${2:-}
name="fastoche-smoke-$$"
base="http://127.0.0.1:3000"

docker run -d --name "$name" -p 127.0.0.1:3000:3000 "$image" >/dev/null
cleanup() {
  local status=$?
  if [ "$status" -ne 0 ]; then
    echo "--- container logs"
    docker logs "$name" 2>&1 | tail -50
  fi
  docker rm -f "$name" >/dev/null 2>&1 || true
}
trap cleanup EXIT

fail() {
  echo "FAIL: $*" >&2
  exit 1
}

# The server is up when /version answers.
for _ in $(seq 1 30); do
  curl -fs "$base/version" >/dev/null && break
  sleep 1
done
version=$(curl -fs "$base/version") || fail "/version does not answer"
echo "/version: $version"
if [ -n "$commit" ]; then
  [[ $version == *"\"image\":\"$image\""* ]] || fail "/version does not report image $image"
  [[ $version == *"\"commit\":\"$commit\""* ]] || fail "/version does not report commit $commit"
fi

# The page renders, and its scripts and icons are served.
page=$(curl -fs "$base/") || fail "/ does not answer"
[[ $page == *'<html lang="fr"'* && $page == *Fastoche* ]] || fail "/ is not the game"
script=$(grep -o '/_next/static/[^"]*\.js' <<<"$page" | head -1 || true)
[ -n "$script" ] || fail "/ links no script"
for path in "$script" /manifest.webmanifest /icon-512.png; do
  curl -fs -o /dev/null "$base$path" || fail "$path is missing"
done

echo "OK: $image serves the game"
