# ADR-0006: Die KI läuft bei einem Anbieter mit Verarbeitung in der EU

Status: **Vorgeschlagen** · 2026-12-25 · Issue [#5](https://github.com/trashures/symptide/issues/5)

## Kontext

Texte mit Gesundheitsbezug gehen an Workers AI. Cloudflare speichert sie laut eigener Angabe nicht und trainiert nicht damit, bietet für Workers AI aber keine Festlegung der Verarbeitung auf die EU.

## Entscheidung

Wir rufen Mistral für Text und Aufnahmen direkt auf, immer über den EU-Zugang `api.eu.mistral.ai`. Workers AI entfällt. Umfang der Daten und Prüfung der Antworten bleiben gleich. Sprechen und Empfehlungen sind aus, bis die Person sie einschaltet, Mahlzeiten deckt die Einwilligung ab.

## Konsequenzen

- Verarbeitet wird laut Mistral in Rechenzentren in Ländern der EU und der EFTA ([Regional inference](https://docs.mistral.ai/studio-api/regional-inference)). Konto, Abrechnung und Nutzungsdaten können woanders liegen, einzelne Unterauftragnehmer auch. Die App schreibt darum bei der KI „in Europa“.
- Mistral bewahrt Ein- und Ausgaben bis zu 30 Tage auf, um Missbrauch zu erkennen. Ohne Aufbewahrung geht es nur auf Antrag ([Zero data retention](https://docs.mistral.ai/admin/monitor-comply/zero-data-retention)). Bei Workers AI wurde nach Angabe von Cloudflare nichts gespeichert.
- Im kostenlosen Modus kann Mistral mit den Daten trainieren, bis das im Konto abgeschaltet ist ([Anleitung](https://help.mistral.ai/en/articles/455207)). Das muss vor dem Release aus sein.
- Text rechnet Mistral Small 4 in fester Fassung, 0,15 $ je Million Token hinein und 0,60 $ heraus, über den EU-Zugang 10 % mehr ([Preise](https://docs.mistral.ai/inference/pricing)). Das kostenlose Kontingent von Workers AI entfällt, die Grenzen je Person stehen in ADR-0021.
- Empfänger und Aufbewahrung ändern sich, darum steigt die Fassung der Einwilligung und die App fragt alle einmal neu.

Angaben von Mistral gelesen am 2026-12-28.

## Alternativen

- Bei Workers AI bleiben: Ort der Verarbeitung nicht zugesichert.
- KI ganz weglassen: einfachste Lösung, falls sie kaum genutzt wird.
