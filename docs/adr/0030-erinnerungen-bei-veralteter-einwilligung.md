# ADR-0030: Erinnerungen laufen weiter, solange eine neue Einwilligung aussteht

Status: **Vorgeschlagen** · 2026-12-30 · Issue #141

## Kontext

Ändert sich der Text der Einwilligung (`FASSUNG`), nimmt der Server keine neuen Einträge an, bis die Person neu zustimmt. Der Versand der Erinnerungen fragte noch nie nach der Fassung. Es war offen, ob das so gewollt ist.

## Entscheidung

Erinnerungen kommen weiter, solange die Person angemeldet ist und nicht widerrufen hat, auch wenn die neue Fassung noch unbeantwortet ist. Ein Widerruf beendet sie.

## Konsequenzen

- Niemand verliert still eine Erinnerung an ein Medikament.
- Der Server liest dafür weiter gespeicherte Erinnerungen und die Einträge zu Medikamenten, auf Grundlage des früheren Ja. Ob das rechtlich reicht, hat niemand mit Fachkenntnis geprüft.
- Eine Mitteilung, die beim Widerruf schon unterwegs ist, kann bis zu einer Stunde später ankommen. Beide Datenschutzseiten sagen das.
- Meldet sich ein Gerät genau während des Widerrufs an, bleibt es nicht gespeichert.

## Alternativen

- Anhalten bis zum neuen Ja: Eine Erinnerung fiele aus, ohne dass die Person weiß, warum.
- Nur für eine Frist weiterlaufen lassen: Danach fiele sie genauso still aus.
