# ADR-0016: Jede Person kann ihr Garmin-Konto verbinden, die Daten kommen nur herein

Status: **Vorgeschlagen** · 2026-12-27 · Issue [#42](https://github.com/trashures/symptide/issues/42)

## Kontext

Schlaf, Ruhepuls und Stress können helfen, Beschwerden einzuordnen, und viele Uhren messen sie schon. Heute nimmt Symptide nur Einträge aus Unslip an, fest für eine Person und mit einem gemeinsamen Schlüssel. Garmin bietet [zwei Zugänge](https://developer.garmin.com/gc-developer-program/overview/): die Personal API nur für die eigenen Daten und ohne kommerzielle Nutzung, und Starter Access für Apps mit mehreren Nutzern, auf Antrag.

## Entscheidung

In den Einstellungen gibt es „Mit Garmin verbinden“. Die Person stimmt zu, meldet sich bei Garmin an (OAuth 2.0), danach schickt Garmin neue Werte an Symptide. Wir nutzen dafür Starter Access. Daten aus Garmin werden nie an andere weitergegeben und gehen nicht an die KI.

## Konsequenzen

- Die Schnittstelle bekommt ein festes, geprüftes Format mit Version und Herkunft je Wert. Garmin ist ein eigener Baustein, der in dieses Format übersetzt. Weitere Quellen kommen genauso dazu.
- Ein späterer Export an andere lässt Werte aus Garmin immer weg. Die eigene Sicherung der Person enthält sie.
- Garmin schickt nur Neues, nichts aus der Zeit vor dem Verbinden. Was beim Empfang verloren geht, lässt sich mit Starter Access nicht nachholen.
- Zugangsschlüssel zu Garmin liegen je Person in der Datenbank, verschlüsselt mit einem Secret. Trennen beendet den Zugang bei Garmin.
- Garmin erfährt, dass die Person Symptide nutzt. Das und die Einwilligung gehören in die Datenschutzerklärung (Issue #2), die vor dem Antrag online sein muss.
- Der [veröffentlichte Vertrag](https://developerportal.garmin.com/sites/default/files/Garmin%20Connect%20Developer%20Program%20Agreement.pdf) (FRM-0952 Rev. B, gelesen am 2026-12-27) verbietet ohne schriftliche Erlaubnis, mit der API Einnahmen zu erzielen (5.2 e) oder Daten über eine eigene API an fremde Dienste zu geben (5.2 o). Garmin darf mit 30 Tagen Frist Gebühren einführen (10.1). Die Verbindung gehört darum vorerst nicht zu den bezahlten Extras aus [ADR-0005](0005-bezahlmodell.md).
- Offen: ob für Starter Access ein neuerer Vertrag gilt. Das klärt sich vor dem Antrag.

## Alternativen

- Personal API: sofort nutzbar, aber laut Garmin nicht für Apps mit mehreren Nutzern. Jede Person müsste selbst einen Schlüssel anlegen und regelmäßig erneuern.
- Über Apple Health: braucht eine iOS-App und hilft auf Android nicht.
- Ein Sammeldienst für viele Uhren: weniger Arbeit, aber ein weiterer Empfänger von Gesundheitsdaten und laufende Kosten.
