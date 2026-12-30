# ADR-0027: Wie stark eine Krankheit war, steht als Verlauf bei der Krankheit

Status: **Vorgeschlagen** · 2026-12-30

## Kontext

Eine Erkältung ist erst leicht, dann stark, dann wieder leicht. Bisher kennt die App nur Beginn und Ende (ADR-0026). Zu sehen war das als gleichmäßiges Band, ohne Verlauf. Wie stark jemand krank war, ist eine neue Angabe über die Gesundheit.

## Entscheidung

`meta/krank` bekommt je Krankheit das Feld `verlauf`: ein Tag oder ein Zeitpunkt und dazu 1 (leicht), 2 (mittel) oder 3 (stark). Eine Angabe gilt, bis die nächste kommt, höchstens bis zum Ende der Krankheit oder des Schubs. Ein Tag mit eigener Angabe zählt nur nach dieser, nicht nach der vom Vortag. Eingetragen wird sie nur von Hand, mit einem Tipp auf der Karte in der Timeline oder nachträglich durch Ziehen an der Welle. Timeline und Drift zeigen sie als Flut am linken Rand.

## Konsequenzen

- Das Feld kommt nur dazu. Eine ältere Fassung der App übergeht es, Zurückrollen geht.
- Hat jemand nichts gesagt, zeichnet die App die mittlere Höhe, schreibt aber kein Wort dazu und speichert nichts.
- Wie alles in `meta/krank` lesen Rückblick, Zusammenhänge und KI den Verlauf nicht.
- Die Datenschutzerklärung nennt die Stärke. Der Einwilligungstext nennt Krankheiten schon, darum bleibt `FASSUNG` gleich.
- Die Worte sind die drei, die es bei Symptomen schon gibt. Es kommt kein Gesundheitstext dazu.

## Alternativen

- Je Tag ein Eintrag unter `log/`: ginge in den Rückblick und damit an die KI.
- Die Stärke aus Symptomen schätzen: Die App würde etwas über die Gesundheit behaupten, das niemand gesagt hat.
