# ADR-0031: Rückenschmerzen aus Unslip laufen auf Wunsch als Bandscheibenvorfall mit

Status: **Vorgeschlagen** · 2026-12-31

## Kontext

Wer Unslip nutzt, gibt dort laufend an, wie stark der Rücken schmerzt. Diese Einträge kommen schon in Symptide an. Eine Krankheit läuft als Welle am Rand mit (ADR-0027), wird aber nur von Hand eingetragen. Aus Symptomen auf eine Krankheit zu schließen, hat ADR-0027 ausgeschlossen.

## Entscheidung

Auf der Seite von Unslip unter „Verbindungen“ gibt es den Schalter „Bandscheibenvorfall am Rand“. Er ist erst aus. Eingeschaltet berechnet die App die Welle beim Anzeigen aus den Schmerzangaben von Unslip: Jede gilt, bis die nächste kommt, „Keine Rückenschmerzen“ beendet den Zeitraum. Gespeichert wird nur der Schalter (`meta/unslip.krank`), nie eine Krankheit.

## Konsequenzen

- Den Namen der Krankheit sagt die Person mit dem Schalter, nicht die App. Selbst eingetragene Rückenschmerzen zählen nicht mit.
- Unslip schickt nichts Neues, die Schnittstelle bleibt gleich. Ändert oder löscht Unslip einen Eintrag, stimmt die Welle von selbst.
- Rückblick, Zusammenhänge und KI bekommen davon nichts, wie bei allen Krankheiten.
- Kommt lange keine Angabe, läuft die Welle mit der letzten weiter. Getrennt oder ausgeschaltet verschwindet sie, die Einträge bleiben.

## Alternativen

- In `meta/krank` speichern: Dann gäbe es zwei Stände, die auseinanderlaufen.
- Unslip schickt die Krankheit selbst: neue Art von Daten über die Schnittstelle, ohne dass es dafür mehr zu sehen gäbe.
- Immer an, sobald Unslip verbunden ist: Die App würde eine Diagnose behaupten, die niemand genannt hat.
