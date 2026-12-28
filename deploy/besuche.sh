#!/usr/bin/env bash
# Zeigt die anonyme Zählung von get.sympti.de (src/webseite.js): Aufrufe, Herkunft und Klicks zur App.
#   deploy/besuche.sh        # die letzten 30 Tage
#   deploy/besuche.sh 7
# Braucht ein eigenes Token nur mit „Account Analytics: Read“ für das Konto von Symptide in ANALYTICS_API_KEY, nie das Token vom Deploy.
# Cloudflare hebt die Daten drei Monate auf.
set -euo pipefail
tage=${1:-30}
[[ "$tage" =~ ^[0-9]{1,3}$ ]] || { echo "Tage als Zahl, z. B. 30" >&2; exit 2; }
: "${ANALYTICS_API_KEY:?fehlt, siehe Kopf dieser Datei}"
konto=20836abaa31a5b3b19dfa35aff33e7d4
seit="timestamp > NOW() - INTERVAL '$tage' DAY"
n="SUM(_sample_interval)" # bleibt richtig, wenn Cloudflare nur Stichproben speichert

frage() { # Titel, Spalten, SQL
  printf '\n== %s (letzte %s Tage)\n%s\n' "$1" "$tage" "$2"
  curl -sS --fail-with-body --max-time 30 "https://api.cloudflare.com/client/v4/accounts/$konto/analytics_engine/sql" \
    -H "Authorization: Bearer $ANALYTICS_API_KEY" --data-binary "$3 FORMAT TabSeparated"
}
gruppe() { # Titel, Name der Spalte, Feld, Bedingung
  frage "$1" "$2"$'\tanzahl' "SELECT $3 AS was, $n AS anzahl FROM symptide_website_besuche WHERE $seit AND blob6 = 'mensch' AND $4 GROUP BY was ORDER BY anzahl DESC LIMIT 30"
}

frage "Pro Tag" $'tag\tart\twer\tanzahl' "SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS tag, blob1 AS art, blob6 AS wer, $n AS anzahl FROM symptide_website_besuche WHERE $seit GROUP BY tag, art, wer ORDER BY tag, art, wer"
gruppe "Seiten" seite blob2 "blob1 = 'seite'"
gruppe "Herkunft (leer: direkt, ohne Angabe oder von dieser Webseite)" domain blob3 "blob1 = 'seite'"
gruppe "Kampagnen (?src=...)" src blob4 "blob1 = 'seite' AND blob4 != ''"
gruppe "Klicks zur App" ziel blob1 "blob1 = 'app'"
gruppe "Länder" land blob5 "blob1 = 'seite'"
