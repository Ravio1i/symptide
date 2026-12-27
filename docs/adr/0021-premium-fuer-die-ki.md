# ADR-0021: Die KI gehört zu Premium, gekauft wird über Mollie

Status: **Vorgeschlagen** · 2026-12-27 · Issue #3, #55 · ersetzt mit der Annahme [ADR-0005](0005-bezahlmodell.md)

## Kontext

Die KI kostet je Aufruf Geld, alles andere fast nichts. Der Inhaber will die KI-Funktionen deshalb verkaufen, über Mollie oder einen App Store. Symptide ist eine PWA, einen Kauf über Apple oder Google gäbe es nur mit einer eigenen Store-App. ADR-0005 wollte Auswertungen und einen Bericht verkaufen.

## Entscheidung

Frei sprechen, Empfehlungen und das Zerlegen von Mahlzeiten gehören zu Premium. Eintragen, Timeline, Kalender, Rückblick, Warnhinweise und Download bleiben kostenlos, Werbung gibt es nicht. Verkauft werden über Mollie ein Monatsabo und 12 Monate als einmalige Zahlung. Wer beim Einschalten von Premium schon ein Konto hat, behält die KI kostenlos.

## Konsequenzen

- Premium ist aus, bis alle Secrets gesetzt sind (README, „Premium“). Bis dahin ist die KI für alle offen. Die Preise sind Einstellungen, kein Code. Vorschlag: 2,99 € im Monat, 24,99 € für 12 Monate.
- Die 12 Monate verlängern sich nicht. Nach der ersten Laufzeit müsste ein Jahresabo jederzeit mit höchstens einem Monat Frist kündbar sein ([§ 309 Nr. 9 BGB](https://nexvyra.de/fakten/laufzeitvertraege-abo-mindestlaufzeit-kuendigungsfrist-309-nr-9-bgb)), das hieße anteilig erstatten.
- Mollie bekommt Betrag und Vertragsnummer, dazu, was die Person dort eingibt. Kennung, E-Mail-Adresse und Einträge gehen nicht dorthin, der Verwendungszweck nennt die App nicht. Die Rücksprungadresse enthält sympti.de, und dass jemand gekauft hat, weiß Mollie.
- Die E-Mail-Adresse braucht es für die Bestätigung. Bis dahin liegt sie verschlüsselt in der Datenbank, danach bleibt nur der Prüfwert wie in ADR-0017.
- Kündigen ([§ 312k BGB](https://www.gesetze-im-internet.de/bgb/__312k.html)) und widerrufen ([§ 356a BGB](https://www.gesetze-im-internet.de/bgb/__356a.html)) gehen auf `/kuendigen` ohne Anmeldung. Wer die Nummer oder Adresse einer anderen Person kennt, kann deren Vertrag beenden. Die Seite verrät nicht, ob es einen gibt.
- Beim Widerruf geht immer der volle Betrag zurück, von selbst und ohne Abzug für die Nutzung.
- Kontolöschung beendet auch das Abo. Fällt Mollie dabei aus, bleibt eine Zeile ohne Bezug zur Person, bis es geklappt hat.
- Eine zweite Kaufquelle legt eigene Zeilen in `kaeufe` an. Die Prüfung, wer darf, ändert sich dafür nicht.
- Nicht sicher, vor dem Verkauf fachlich klären: Bedingungen und Widerrufsbelehrung, ob die Kleinunternehmerregelung für Käufe aus dem EU-Ausland reicht, ob ein Preis etwas an der Einordnung als Medizinprodukt ändert (#6) und ob Mollie eine App mit diesem Zweck annimmt.

Quellen gelesen am 2026-12-27, dazu [Mollie zu Abos](https://docs.mollie.com/docs/recurring-payments).

## Alternativen

- Store-App mit In-App-Kauf: zweite App, Prüfung und Anteil der Stores. Später möglich.
- Jahresabo, das sich verlängert: mehr Einnahmen, aber die Erstattung nach der ersten Laufzeit und Ärger über vergessene Abos.
- Freie KI mit Tagesgrenze: Kosten blieben beim Betreiber.
