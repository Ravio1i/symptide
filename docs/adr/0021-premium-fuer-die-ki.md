# ADR-0021: Die KI gibt es kostenlos in kleinen Mengen, Premium hebt die Grenzen auf

Status: **Vorgeschlagen** · 2026-12-27 · Issue #3, #55 · ersetzt mit der Annahme [ADR-0005](0005-bezahlmodell.md)

## Kontext

Die KI kostet je Aufruf Geld, alles andere fast nichts. Der Inhaber will sie deshalb verkaufen, aber nicht ganz hinter eine Bezahlschranke stellen: ohne Konto keine KI, mit Konto am Anfang mehr zum Testen, danach wenig, mit Premium alles. Außerdem will er Freunden Premium schenken können. Symptide ist eine PWA, einen Kauf über Apple oder Google gäbe es nur mit einer eigenen Store-App. ADR-0005 wollte Auswertungen und einen Bericht verkaufen.

## Entscheidung

| Stufe | KI |
|---|---|
| ohne Konto oder ohne Einwilligung | keine |
| mit Konto, die ersten 14 Tage | alles, ohne Zahlungsdaten, endet von selbst |
| mit Konto danach | 1 Rückblick mit Empfehlungen je Woche, 1-mal frei erzählen und 20 Mahlzeiten je Tag |
| Premium | ohne diese Grenzen |

Für alle gelten höchstens 200 Aufrufe am Tag gegen Missbrauch, davon 30 Aufnahmen, denn die kosten am meisten. Eintragen, Timeline, Kalender, der Rückblick selbst, Zusammenhänge, Warnhinweise und Download sind immer kostenlos, Werbung gibt es nicht. Verkauft wird zum Start nur an Personen mit Wohnsitz in Deutschland, über Mollie: ein Monatsabo für 2,99 € und 12 Monate für einmal 24,99 €. Wer beim Einschalten von Premium schon ein Konto hat, behält die KI kostenlos ohne die Grenzen. Schenken geht mit Codes, die der Betreiber in der App erstellt.

## Konsequenzen

- Premium ist aus, bis alle Secrets gesetzt sind (README, „Premium“). Bis dahin gibt es keine Grenzen, und es wird nichts gezählt. Preise und Mengen sind Einstellungen, kein Code.
- Der Server zählt mit, sonst ließen sich die Grenzen umgehen. Er speichert je Person nur Art, laufenden Tag oder Woche und Anzahl, dazu den Beginn der Testphase. Was scheitert oder nichts ergibt, zählt nur für die Obergrenze.
- Ein Tag beginnt um Mitternacht in Deutschland, eine Woche am Montag. Woanders verschiebt sich das um die Zeitzone.
- Einmal erzählen heißt: eine Aufnahme oder ein getippter Text, dreimal ausfüllen lassen. So kann man den Text noch verbessern.
- Wer sein Konto löscht und neu anlegt, bekommt eine neue Testphase. Dagegen müsste man gelöschte Konten wiedererkennen, das wäre schlimmer.
- Geschenkcodes gelten 30 Tage, 12 Monate oder dauerhaft, gehen einmal und verfallen nach 30 Tagen. Gespeichert ist nur ihr Hash. Wer sie erstellen darf, steht in der Tabelle `betreiber`. Dieses Recht kann nichts anderes: Es zeigt keine Personen und auch nicht, ob ein Code eingelöst ist, denn das verriete, dass jemand Bestimmtes Symptide nutzt.
- Die 12 Monate verlängern sich nicht. Nach der ersten Laufzeit müsste ein Jahresabo jederzeit mit höchstens einem Monat Frist kündbar sein ([§ 309 Nr. 9 BGB](https://nexvyra.de/fakten/laufzeitvertraege-abo-mindestlaufzeit-kuendigungsfrist-309-nr-9-bgb)), das hieße anteilig erstatten.
- Mollie bekommt Betrag und Vertragsnummer, dazu, was die Person dort eingibt. Kennung, E-Mail-Adresse und Einträge gehen nicht dorthin, der Verwendungszweck nennt die App nicht. Die Rücksprungadresse enthält sympti.de, und dass jemand gekauft hat, weiß Mollie.
- Die E-Mail-Adresse braucht es für die Bestätigung. Bis dahin liegt sie verschlüsselt in der Datenbank, danach bleibt nur der Prüfwert wie in ADR-0017. Die App merkt sich die Adresse nur auf dem Gerät, damit sie beim Kündigen schon dasteht.
- Der Betreiber bekommt bei Kauf, Kündigung und Widerruf eine kurze Mail mit der Vertragsnummer, ohne Name und Adresse der Person. Alle Angaben bekommt er nur, wenn er selbst etwas prüfen muss.
- Kündigen ([§ 312k BGB](https://www.gesetze-im-internet.de/bgb/__312k.html)) und widerrufen ([§ 356a BGB](https://www.gesetze-im-internet.de/bgb/__356a.html)) gehen auf `/kuendigen` ohne Anmeldung. Wer die Nummer oder Adresse einer anderen Person kennt, kann deren Vertrag beenden. Die Seite verrät nicht, ob es einen gibt.
- Beim Widerruf geht immer der volle Betrag zurück, von selbst und ohne Abzug für die Nutzung.
- Der Wohnsitz ist eine Angabe der Person und steht als Land beim Vertrag. Andere Länder brauchen vorher eine Klärung der Umsatzsteuer.
- Zurück geht eine Zahlung nur, wenn es dafür nie Premium gab. Eine Abbuchung, die bei der Kündigung schon unterwegs war, wird erstattet und verlängert nichts.
- Ohne „Über Geräte hinweg speichern“ läuft der Vertrag weiter. Die App warnt vorher und zeigt ihn danach weiter an.
- Findet das Kündigungsformular keinen Vertrag, wiederholt die Mail die Angaben nicht, sonst ließen sich darüber fremde Texte verschicken. Die ganze Erklärung gibt es auf der Seite als Datei.
- Kontolöschung beendet auch das Abo. In der Widerrufsfrist geht der volle Betrag dabei von selbst zurück. Fällt Mollie dabei aus, bleibt eine Zeile ohne Bezug zur Person, bis es geklappt hat.
- Eine zweite Kaufquelle legt eigene Zeilen in `kaeufe` an. Die Prüfung, wer Premium hat, ändert sich dafür nicht.
- Nicht sicher, vor dem Verkauf fachlich klären: Bedingungen und Widerrufsbelehrung, ob die Kleinunternehmerregelung für Käufe aus dem EU-Ausland reicht, ob ein Preis etwas an der Einordnung als Medizinprodukt ändert (#6) und ob Mollie eine App mit diesem Zweck annimmt.

Quellen gelesen am 2026-12-27, dazu [Mollie zu Abos](https://docs.mollie.com/docs/recurring-payments).

## Alternativen

- Store-App mit In-App-Kauf: zweite App, Prüfung und Anteil der Stores. Später möglich.
- Jahresabo, das sich verlängert: mehr Einnahmen, aber die Erstattung nach der ersten Laufzeit und Ärger über vergessene Abos.
- KI nur mit Premium: einfacher, aber niemand könnte sie vorher kennenlernen.
- Gutscheine von Mollie oder ein Preis von 0 €: Freunde müssten Zahlungsdaten angeben.
