#!/usr/bin/env bash
set -euo pipefail

if (( $# > 1 )) || [[ $# == 1 && $1 != --dry-run ]]; then
  echo "Usage: $0 [--dry-run]" >&2
  exit 2
fi

cd "$(dirname "$0")/.."
case "$(git remote get-url origin)" in
  https://github.com/SamuelSupe/graphlake-docs|https://github.com/SamuelSupe/graphlake-docs.git|git@github.com:SamuelSupe/graphlake-docs.git) ;;
  *) echo "Expected SamuelSupe/graphlake-docs as origin." >&2; exit 1 ;;
esac
pages=https://github.com/SamuelSupe/graphlake.git
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
git fetch origin refs/heads/main
commit=$(git rev-parse FETCH_HEAD)
mkdir "$work/site"
git archive "$commit" | tar -x -C "$work/site"
git clone --quiet --depth 1 --branch gh-pages "$pages" "$work/pages"

echo "Building graphlake-docs from $commit"
case "$(uname -sr)" in
  Darwin*) engine=(docker --context orbstack) ;;
  Linux*orbstack*) engine=(docker --host unix:///var/run/docker.sock) ;;
  *) echo "Run the release with OrbStack." >&2; exit 1 ;;
esac
"${engine[@]}" run --rm --user "$(id -u):$(id -g)" --volume "$work/site:/site" \
  --workdir /site node:24-alpine node build.mjs

dist="$work/site/dist"
test -f "$dist/.nojekyll"
for file in {,zh/}index.html {,zh/}docs/index.{html,json} assets/graphlake-{en,zh-CN}.mp4 assets/cover-{en,zh-CN}.webp; do
  test -s "$dist/$file" || { echo "Missing output: $file" >&2; exit 1; }
done

# Replace tracked files only in the temporary checkout, including removed pages.
git -C "$work/pages" rm -rq -- .
cp -R "$dist/." "$work/pages/"
git -C "$work/pages" add --all
git -C "$work/pages" diff --cached --stat
if [[ ${1:-} == --dry-run ]]; then
  echo "Dry run complete. No changes published."
  exit 0
fi
if git -C "$work/pages" diff --cached --quiet; then
  echo "GitHub Pages already matches this build."
  exit 0
fi

if [[ $(git ls-remote --exit-code origin refs/heads/main | cut -f1) != "$commit" ]]; then
  echo "Source main advanced during the build. Run the release again." >&2
  exit 1
fi
cd "$work/pages"
git commit -m "Publish GraphLake site from graphlake-docs@$commit"
git push origin HEAD:refs/heads/gh-pages
