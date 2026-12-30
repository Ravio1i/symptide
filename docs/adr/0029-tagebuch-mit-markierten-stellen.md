# ADR-0029: Der erzählte Text bleibt als Tagebuch, Stellen darin zeigen auf ihre Einträge

Status: **Vorgeschlagen** · 2026-12-30

## Kontext

Wer frei erzählt, bekommt Einträge daraus. Bisher blieb vom Text nur der Rest, der in keinen Eintrag passte, als Notiz. Damit ging verloren, wie es zusammenhing. Der Text soll ganz bleiben und zeigen, was daraus ein Eintrag wurde.

## Entscheidung

Der ganze Text wird eine Notiz mit einem neuen Feld: `{ kind: 'notiz', t, note, marken: [{ von, bis, id }] }`. `von` und `bis` zählen Zeichen in `note`, `id` ist die Kennung des Eintrags unter `log/`. Hat eine Notiz `marken`, heißt sie in der App Tagebuch.

Die Einträge wissen nichts vom Tagebuch und sind gewöhnliche Einträge. Gespeichert wird erst nach dem Prüfen. Der Text bleibt nur, wenn der Schalter dafür an ist, bei einem bloßen Stichwort wie „leichte Kopfschmerzen“ ist er aus.

Ohne Zustimmung zur KI sucht `public/tagebuch.js` auf dem Gerät nach Wörtern, die es schon kennt.

## Konsequenzen

- Der Server speichert mehr Text als bisher. Einwilligungstext am Feld und Datenschutzerklärung sagen das. `FASSUNG` 4 kommt mit Aktivitäten ([ADR-0028](0028-aktivitaeten-mit-name-und-dauer.md)) und gilt für beides, solange beides im selben Release erscheint. Sonst braucht es 5.
- Die KI bekommt nichts Neues. Der Server rechnet nur aus, wo im Text ein Fund steht, und schickt die Stelle mit, wenn die App danach fragt (`stellen`).
- Ein gelöschter Eintrag lässt den Text stehen, seine Marke wird nicht mehr gezeichnet. Wird der Text geändert, wandern die Marken mit, Einträge verschwinden dadurch nie. Wer das Tagebuch löscht, entscheidet, ob die Einträge mitgehen.
- Eine ältere Fassung der App zeigt beim Zurückrollen eine gewöhnliche Notiz. Ändert man sie dort, gehen die Marken verloren, Text und Einträge bleiben.
- Notizen gehen weiter nicht in die Zeilen für die KI-Empfehlungen und nicht in die Muster.

## Alternativen

- Marken an den Einträgen speichern: Jede Textänderung müsste jeden Eintrag ändern, und ein Import könnte sie überschreiben.
- Marken im Text selbst, etwa als Klammern: Ältere Fassungen und der Export zeigten sie mit.
- Weiter nur den Rest speichern: spart Text, erzählt aber nichts.
