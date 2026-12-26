# ADR-0008: Gespeichert werden deutsche Namen, übersetzt wird beim Anzeigen

Status: **Vorgeschlagen** · 2026-12-26

## Kontext

Die App gibt es auf Deutsch und Englisch, je Person umschaltbar. Bestehende Einträge tragen deutsche Symptomnamen, und Rückblick, Wissen und Warnhinweise hängen an diesen Namen.

## Entscheidung

Mitgelieferte Symptome, Gefühle und Mahlzeitenarten werden in jeder Sprache unter ihrem deutschen Namen gespeichert. Die Übersetzung passiert erst beim Anzeigen. Eigene Namen, Notizen und Mahlzeiten bleiben, wie sie eingegeben wurden.

## Konsequenzen

- Kein bestehender Eintrag ändert sich, Umschalten geht jederzeit in beide Richtungen, und gezählt wird über beide Sprachen zusammen.
- Der Download der Daten enthält auch bei englischer Anzeige deutsche Namen.
- Jeder neue Text braucht eine englische Zeile, ein Test prüft das. Gesundheitstexte gibt es damit doppelt, und beide Fassungen brauchen eine fachliche Prüfung.

## Alternativen

- Namen in der Sprache der Person speichern: Einträge derselben Person zerfallen beim Umschalten in zwei Symptome.
- Neutrale Kennungen speichern: sauberer, aber alle bestehenden Einträge müssten umgeschrieben werden.
