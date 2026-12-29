# ADR-0026: Krankheiten stehen neben den Einträgen, Supplements bleiben Einträge der Art Medizin

Status: **Vorgeschlagen** · 2026-12-29

## Kontext

Man soll Krankheiten festhalten können, auch chronische. Anders als ein Symptom haben sie einen Beginn und ein Ende oder kommen in Schüben. Supplements lagen bisher bei Medizin. Beides sind Gesundheitsdaten.

## Entscheidung

Krankheiten liegen in `meta/krank`, nicht unter `log/`. Die App erkennt keine und schließt nie aus Symptomen darauf, eingetragen wird nur von Hand. Supplements bleiben Einträge der Art `med`. Welcher Name ein Supplement ist, legt die Person fest, gespeichert in `meta/supplemente`. Ein allgemeiner Hinweis sagt überall im selben Wortlaut, dass Symptide keine Medizin-, Physio- oder Psychotherapie-App ist.

## Konsequenzen

- Rückblick, Zusammenhänge und KI lesen nur `log/`, darum bekommt die KI keine eingetragene Krankheit. Wer frei spricht und dabei eine nennt, schickt sie wie bisher als Teil des Textes mit.
- Alte Einträge und Erinnerungen bleiben unverändert, und eine ältere Fassung der App läuft beim Zurückrollen weiter. Sie zeigt Supplements als Medizin und Krankheiten gar nicht.
- Dauerhaftes markiert im Kalender nur seine Schübe, sonst wäre jeder Tag markiert.
- Der Einwilligungstext nennt die neue Art, darum fragt die App alle neu (`FASSUNG` 3).
- Der Hinweis entscheidet nicht, ob Symptide rechtlich ein Medizinprodukt ist (#6).

## Alternativen

- Je Tag ein Eintrag „krank“: viele Einträge für eine Sache, und das Ende wäre geraten.
- Eine eigene Art `supp` unter `log/`: Erinnerungen, „schon genommen“ und Zusammenhänge müssten beide Arten kennen, und alte Einträge müssten umgeschrieben werden.
- Warnhinweise je Krankheit: neue Gesundheitstexte, die niemand geprüft hat.
