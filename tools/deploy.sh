#!/bin/sh
# Builds the site and publishes it to the gh-pages branch, which GitHub Pages serves.
set -e
cd "$(dirname "$0")/.."
npm run build
touch dist/.nojekyll
W=$(mktemp -d)
cp -R dist/. "$W"
git -C "$W" init -q -b gh-pages
git -C "$W" config user.name "$(git config user.name)"
git -C "$W" config user.email "$(git config user.email)"
git -C "$W" add -A
git -C "$W" commit -q -m "Publish site"
git -C "$W" -c credential.helper= -c credential.helper='!gh auth git-credential' push -q -f "$(git remote get-url origin)" gh-pages
echo "Published. The live site updates in a minute or so."
