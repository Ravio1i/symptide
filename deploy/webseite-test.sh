#!/usr/bin/env bash
# Prüft nach einem Deploy, ob diese Version der Webseite läuft und Rechtstexte und Preise ausgefüllt sind.
#   deploy/webseite-test.sh https://get.sympti.de 0.3.0
# Gibt nie den Inhalt einer Seite aus, darin stehen Name und Anschrift.
set -euo pipefail
base=${1:?Aufruf: webseite-test.sh <Adresse> <Version>}; base=${base%/}
version=${2:?Aufruf: webseite-test.sh <Adresse> <Version>}
tries=${SMOKE_TRIES:-12} wait=${SMOKE_WAIT:-10}

hole() { curl -fsS --max-time 20 "$base$1?smoke=$(date +%s)-$$"; }
stand() { [ "$(hole /version.json | jq -r .version)" = "$version" ]; }
seite() { local text; text=$(hole "$1") && grep -q "<h1>$2" <<<"$text" && ! grep -qF '{{' <<<"$text"; }
start() { seite / ''; }
impressum() { seite /impressum/ Impressum; }
datenschutz() { seite /datenschutz/ Datenschutz; }
# Beide Seiten mit den Preisen, ältere Versionen haben sie noch nicht
preise() { [ ! -d website/preise ] || { seite /preise/ Preise && seite /en/prices/ Prices; }; }
# Diese Adresse steht im Eintrag bei Google Play
konto() { [ ! -d website/konto-loeschen ] || { seite /konto-loeschen/ 'Konto löschen' && seite /en/delete-account/ 'Delete account'; }; }
# Ältere Versionen, auf die man zurückrollt, haben noch keine englischen Seiten
englisch() { [ ! -d website/en ] || { seite /en/ '' && seite /en/legal-notice/ 'Legal notice' && seite /en/privacy/ Privacy; }; }
# Der Umweg zur App, ohne ihn führt jeder Knopf ins Leere. Ältere Versionen haben ihn noch nicht
los() { [ ! -f src/webseite.js ] || [ "$(curl -sS --max-time 20 -o /dev/null -w '%{redirect_url}' "$base/los")" = https://app.sympti.de/ ]; }

for check in stand start impressum datenschutz preise konto englisch los; do
  for try in $(seq 1 "$tries"); do
    if "$check" 2>/dev/null; then echo "ok   $check"; continue 2; fi
    [ "$try" -eq "$tries" ] || sleep "$wait"
  done
  echo "::error::$base: Prüfung \"$check\" ist gescheitert (erwartet: Version $version)"; exit 1
done
