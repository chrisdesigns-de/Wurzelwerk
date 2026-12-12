#!/usr/bin/env bash
# Kopiert die Wurzelwerk-Web-App in die Android-App (app/src/main/assets/www).
# Aufruf: scripts/sync-web.sh /pfad/zum/wurzelwerk-repo
set -euo pipefail
SRC="${1:-../wurzelwerk}"
DEST="$(cd "$(dirname "$0")/.." && pwd)/app/src/main/assets/www"
[ -f "$SRC/index.html" ] || { echo "Keine Web-App unter $SRC gefunden" >&2; exit 1; }
rm -rf "$DEST"
mkdir -p "$DEST"
( cd "$SRC" && tar --exclude=.git --exclude=.github --exclude=.htaccess --exclude=README.md --exclude=LICENSE -cf - . ) | ( cd "$DEST" && tar -xf - )
echo "Web-App nach $DEST kopiert ($(cd "$SRC" && git rev-parse --short HEAD 2>/dev/null || echo ohne-git))"
