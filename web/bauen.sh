#!/bin/sh
# Baut die Web-App als ZIP für den Webspace: ./web/bauen.sh [Zielordner]
set -e
cd "$(dirname "$0")/.."
ziel=$(cd "${1:-.}" && pwd)
version=$(sed -n "s/^ *version: '\([^']*\)'.*/\1/p" app/src/main/assets/www/js/config.js)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -r app/src/main/assets/www/. "$tmp/"
cp -r web/.htaccess web/api "$tmp/"
rm -f "$tmp/.gitignore"
rm -f "$ziel/Wurzelwerk-Web-App-$version.zip"
(cd "$tmp" && zip -qr -X "$ziel/Wurzelwerk-Web-App-$version.zip" .)
echo "$ziel/Wurzelwerk-Web-App-$version.zip"
