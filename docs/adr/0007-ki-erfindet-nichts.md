# ADR-0007: Gesundheitstexte stehen fest im Code, die KI ergänzt nichts

Status: **Angenommen (nachgetragen)** · 2026-12-25

## Kontext

Falsche Aussagen zu Symptomen oder zur Schwangerschaft können schaden.

## Entscheidung

Texte zu Symptomen, Gefühlen und Schwangerschaft stehen mit Quelle und Lesedatum im Code. Beim Sprechen verwirft der Server alles ohne Beleg im gesprochenen Text. Im Schwangerschaftsmodus sind die Empfehlungen der KI gesperrt.

## Konsequenzen

- Ein neues Symptom braucht einen neuen Text, ein Test prüft das.
- Die Texte zur Schwangerschaft sind nicht ärztlich geprüft.

## Alternativen

- Texte von der KI schreiben lassen: nicht nachprüfbar.
