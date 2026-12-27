#!/bin/sh
# Installs the importer deps on the cache PVC (only when they change) and runs it.
# @actual-app/api must equal the Actual server version, so it is read from /info.
set -eu

mkdir -p /cache/app "$ACTUAL_DATA_DIR"
cd /cache/app

VER=$(node -e "fetch(process.env.ACTUAL_SERVER_URL + '/info').then(r => r.json()).then(j => console.log(j.build.version))")
case "$VER" in
  ''|*[!0-9.]*) echo "Unexpected Actual server version: '$VER'" >&2; exit 1 ;;
esac
echo "Actual server version: $VER"

sed "s/__ACTUAL_API_VERSION__/$VER/" /scripts/package.json > package.json.new
if [ ! -d node_modules ] || ! cmp -s package.json.new package.json; then
  mv package.json.new package.json
  npm install --omit=dev --no-audit --no-fund || { rm -f package.json; exit 1; }
else
  rm -f package.json.new
fi

cp /scripts/import.mjs import.mjs
exec node import.mjs
