#!/usr/bin/env bash
# Trägt die Version in public/ ein, direkt vor dem Deploy: deploy/stand.sh <dev|prod> <Version>
# Die App zeigt sie unten in den Einstellungen, die Prüfung nach dem Deploy liest /version.json. Auf dev heißt die App
# „Symptide Dev“, damit man sie nicht verwechselt. Ändert Dateien im Arbeitsordner, darum nur im Deploy aufrufen.
set -euo pipefail
ziel=${1:?Aufruf: stand.sh <dev|prod> <Version>} version=${2:?Aufruf: stand.sh <dev|prod> <Version>}
[[ "$ziel" =~ ^(dev|prod)$ ]] || { echo "Umgebung ist dev oder prod, nicht $ziel" >&2; exit 1; }
[[ "$version" =~ ^[0-9A-Za-z.+-]+$ ]] || { echo "Ungültige Version" >&2; exit 1; }
leer='<meta name="version" content="">'
grep -qF "$leer" public/index.html || { echo "In public/index.html fehlt $leer" >&2; exit 1; }
sed -i "s|$leer|<meta name=\"version\" content=\"$version\">|" public/index.html
printf '{"version":"%s"}\n' "$version" > public/version.json
[ "$ziel" = dev ] || exit 0
sed -i 's|<title>Symptide</title>|<title>Symptide Dev</title>|; s|\(apple-mobile-web-app-title" content="Symptide\)"|\1 Dev"|' public/index.html
sed -i 's|name":"Symptide"|name":"Symptide Dev"|g' public/manifest.webmanifest
