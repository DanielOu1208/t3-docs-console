#!/bin/bash
# Gets T3 Code's source, adds the Google Docs disguise, builds it and installs it for the desktop app.
set -euo pipefail
cd "$(dirname "$0")"

version="$(cat t3code-version)"
source_dir=.t3code
target="${DOCS_DIR:-$HOME/t3-docs-frontend}"

fail() {
  echo "$*" >&2
  exit 1
}

for tool in git rsync; do
  command -v "$tool" >/dev/null || fail "This script needs $tool."
done
command -v vp >/dev/null ||
  fail "Install Vite+ first: curl -fsSL https://vite.plus | bash
Then open a new terminal and run this again."

if [ ! -f name.txt ]; then
  name="${DOCS_NAME:-}"
  if [ -z "$name" ] && [ -t 0 ]; then
    read -r -p "Your name, for the initial in the corner (Enter for You): " name
  fi
  echo "$name" >name.txt
fi

if [ "$(cat "$source_dir/.docs-version" 2>/dev/null || true)" != "$version" ]; then
  echo "Getting T3 Code $version..."
  rm -rf "$source_dir"
  git -c advice.detachedHead=false clone -q --depth 1 --filter=blob:none --no-checkout \
    -b "v$version" https://github.com/pingdotgg/t3code.git "$source_dir"
  # .repos holds large reference copies the build never reads.
  git -C "$source_dir" sparse-checkout set --no-cone '/*' '!/.repos/'
  git -C "$source_dir" checkout -q
  echo "$version" >"$source_dir/.docs-version"
fi

# Start from clean source each time, so an updated patch never lands on an old one.
git -C "$source_dir" checkout -q -- .
git -C "$source_dir" apply "$PWD/t3code.patch"
rsync -a --delete docs/ "$source_dir/apps/web/src/docs/"

(
  cd "$source_dir"
  vp i
  cd apps/web
  VITE_DOCS_OPERATOR="$(cat ../../../name.txt)" APP_VERSION="$version" \
    T3CODE_WEB_SOURCEMAP=false vp build
)

# The app reloads when index.html changes, so the files it names have to be there first.
# The last build's files go only once the window had time to reload without them.
mkdir -p "$target"
rsync -a --exclude index.html "$source_dir/apps/web/dist/" "$target/"
rsync -a "$source_dir/apps/web/dist/index.html" "$target/"
sleep 10
rsync -a --delete "$source_dir/apps/web/dist/assets/" "$target/assets/"

echo
echo "The Google Docs disguise for T3 Code $version is in $target"
echo "First time: in T3 Code, open View > Use Custom Frontend, paste that path, and choose Trust and Use."
echo "After that, the window reloads by itself."
