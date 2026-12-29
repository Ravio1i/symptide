# ADR-0018: Ohne ausdrückliche Einwilligung wird nichts gespeichert, der Widerruf löscht das Konto

Status: **Vorgeschlagen** · 2026-12-27 · Issue #2 · teilweise ersetzt durch [ADR-0020](0020-ohne-einwilligung-nur-auf-dem-geraet.md) (Nutzung ohne Ja und Widerruf)

## Kontext

Symptide speichert Daten über Gesundheit und Sexualleben. Die DSGVO erlaubt das hier nur mit ausdrücklicher Einwilligung ([Art. 9 Abs. 2 a](https://dsgvo-gesetz.de/art-9-dsgvo/)). Sie muss nachweisbar sein, und der Widerruf muss so einfach sein wie das Ja ([Art. 7](https://dsgvo-gesetz.de/art-7-dsgvo/)). Bei Diensten für Kinder reicht deren eigenes Ja ab 16 ([Art. 8](https://dsgvo-gesetz.de/art-8-dsgvo/)). Gelesen am 2026-12-27 auf einer nicht amtlichen Seite mit dem Verordnungstext. Bisher fragt die App nicht, und löschen lassen sich nur die Einträge, nicht das Konto.

## Entscheidung

Vor dem ersten Eintrag fragt die App einmal nach der Einwilligung und nach dem Alter ab 16, auch alle, die schon ein Konto haben. Ohne Ja nimmt der Server keine Einträge an und gibt nichts an eine KI weiter. Widerrufen heißt Konto löschen: Alles zu der Person verschwindet sofort aus jeder Tabelle.

## Konsequenzen

- Gespeichert werden Zeitpunkt und Fassung des Textes. Ändert sich der Zweck, steigt die Fassung und die App fragt neu.
- Die Frage zeigt nur das Nötige: welche Daten, wofür, die KI, den Widerruf und beide Haken. Der ganze Text steht darunter unter „Mehr dazu“. Kürzen oder Umstellen allein hebt die Fassung nicht an.
- Lesen, Herunterladen und Löschen gehen immer, auch ohne Ja. Einträge, die ein Gerät noch nicht gesendet hat, warten bis zum Ja.
- Mit dem Konto verschwindet auch der Nachweis der Einwilligung. Ob er länger bleiben muss, ist offen.
- Cloudflare kann die Datenbank bis zu 30 Tage zurückdrehen, im freien Tarif 7 ([Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)). So lange steht Gelöschtes noch in den Sicherungen. Nach einem Zurückdrehen müssen gelöschte Konten erneut gelöscht werden.
- Mahlzeiten gehen ohne eigenen Schalter an eine KI, darum nennt die Frage sie ausdrücklich.
- Ob die Texte reichen, sollte jemand mit Fachkenntnis prüfen, bevor neue Konten aufgehen.

## Alternativen

- Widerruf ohne Löschen: Das Konto läge leer herum, und die Einträge dürften trotzdem nicht bleiben.
- Bestehende Personen nicht fragen: Für ihre Daten gilt dasselbe.
- Alter genau prüfen: brächte noch mehr persönliche Daten auf den Server.
