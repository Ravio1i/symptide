#!/usr/bin/env bash
# Prüft vor einem Deploy der App auf Prod, ob die laufende Webseite mindestens so neu ist wie diese Version. Sonst läge
# die Datenschutzerklärung hinter der App zurück. Braucht den ganzen Verlauf im Checkout (fetch-depth: 0).
#   deploy/webseite-stand.sh https://get.sympti.de
set -euo pipefail
base=${1:?Aufruf: webseite-stand.sh <Adresse>}; base=${base%/}
version=$(curl -fsS --max-time 20 --retry 5 --retry-all-errors "$base/version.json?stand=$(date +%s)-$$" | jq -r .version)
# Die Webseite kommt von main, ihre Version endet auf +<Commit> (dev-version.sh)
if [[ "$version" =~ \+([0-9a-f]{7,40})$ ]] && git merge-base --is-ancestor HEAD "${BASH_REMATCH[1]}"; then echo "ok   $base ist auf $version"; exit 0; fi
echo "::error::$base ist auf $version und damit älter als diese Version der App. Erst muss der Lauf \"deploy\" auf main durch sein, dann diesen hier neu starten"; exit 1
