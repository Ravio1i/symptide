# ADR-0023: Die Webseite zählt Aufrufe anonym auf dem Server

Status: **Vorgeschlagen** · 2026-12-28 · Issue #2

## Kontext

Wir wissen nicht, ob jemand get.sympti.de findet und danach die App öffnet. Bei einer App für Gesundheit verrät schon ein Besuch etwas, darum darf eine Zählung niemanden erkennbar machen. Die Webseite von Trashures zählt seit dem 21. Dezember 2026 auf dem Server und ohne Cookies.

## Entscheidung

Ein kleiner Worker (`src/webseite.js`) zählt Seitenaufrufe und Klicks auf „App öffnen“ wie bei Trashures in Workers Analytics Engine bei Cloudflare. Gespeichert werden Zeitpunkt, Art, Seite, Domain der Herkunft, Kampagne, Land und ob es ein Roboter war, nie IP-Adresse, Browserkennung, Cookie oder Kennung. Die App selbst zählt weiter nichts.

## Konsequenzen

- Im Browser läuft nichts dazu, und es kommt kein neuer Empfänger dazu: Cloudflare liefert die Webseite schon aus.
- Wiederkehrende Besuche und Wege über mehrere Seiten sehen wir nicht. Das ist gewollt.
- Cloudflare löscht die Daten nach drei Monaten.
- Kosten: derzeit keine. Frei sind 100.000 Datenpunkte am Tag ([Preise](https://developers.cloudflare.com/analytics/analytics-engine/pricing/), gelesen am 2026-12-28).
- Jede Seite läuft jetzt durch den Worker und zählt zu den 100.000 freien Aufrufen am Tag, die sich Webseite und App teilen. Sind sie verbraucht, antworten auch Impressum und Datenschutz mit einem Fehler ([Grenzen](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), gelesen am 2026-12-28).

## Alternativen

- Cloudflare Web Analytics, Plausible oder Matomo: ein Skript im Browser oder ein weiterer Dienst.
- Nicht zählen: am sparsamsten, aber dann bleibt offen, ob die Webseite etwas bringt.
