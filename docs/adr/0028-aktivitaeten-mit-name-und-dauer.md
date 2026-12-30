# ADR-0028: Eine Aktivität ist nur Name und Dauer und nennt ihre Quelle

Status: **Vorgeschlagen** · 2026-12-30

## Kontext

Gym, Yoga, Cardio oder Meditation sollen sich eintragen lassen. Später füllen das vor allem andere Apps, zum Beispiel Garmin ([ADR-0016](0016-garmin-verbinden.md)). Das Format muss darum Importe vertragen, ohne dass etwas doppelt dasteht.

## Entscheidung

Neue Art `aktiv` unter `log/`: `{ kind: 'aktiv', name, min, t, note, quelle }`. `min` ist die Dauer in Minuten und darf fehlen. `quelle` steht nur bei Einträgen aus einer anderen App. Ein Import schreibt nach `log/<quelle>-<Kennung dort>` wie bei Unslip, `t` ist dann der Beginn. Keine Sätze, Gewichte, Strecken oder Pläne.

## Konsequenzen

- Schickt eine App dieselbe Aktivität noch einmal oder geändert, überschreibt sie ihren eigenen Eintrag.
- Von Hand Eingetragenes überschreibt ein Import nie. Was tun, wenn beides dieselbe Stunde meint, entscheidet der erste Import (Issue #42).
- Im frei erzählten Text erkennt der Server Aktivitäten mit festen Mustern (`src/aktiv.js`). Die KI bekommt denselben Text und dieselbe Anweisung wie vorher.
- Aktivitäten gehen nicht in die Zeilen für die KI-Empfehlungen. Die Zusammenhänge rechnet weiter nur das Gerät.
- Der Einwilligungstext nennt die neue Art, darum fragt die App alle neu (`FASSUNG` 4).
- Eine ältere Fassung der App zeigt beim Zurückrollen nur den Namen, ohne Dauer und Symbol.

## Alternativen

- Als Symptom oder Notiz: ohne Dauer, und Zusammenhänge fänden es nicht.
- Je Sportart eigene Felder: mehr Aufwand beim Eintragen, und die Uhr weiß es ohnehin besser.
