# ADR-0014: Erinnerungen kommen als verschlüsselte Mitteilung über Web Push, voreingestellt ohne das Mittel

Status: **Vorgeschlagen** · 2026-12-27

## Kontext

Eine Erinnerung hilft wenig, wenn man sie erst beim Öffnen der App sieht. Eine Web-App kann sich nicht selbst zu einer Uhrzeit melden: Chrome hat die Entwicklung geplanter Mitteilungen ohne Server beendet, und auf dem iPhone geht es nur über Web Push, ab iOS 16.4 und nur vom Home-Bildschirm. Der Name eines Mittels verrät viel über die Gesundheit und stünde auf dem Sperrbildschirm.

## Entscheidung

Der Server sieht jede Minute nach und schickt fällige Erinnerungen über Web Push. Mitteilungen sind aus, bis man sie je Gerät einschaltet. Voreingestellt steht darin kein Mittel, wer will, stellt auf „Mit Namen“ um. Der Inhalt ist in beiden Fällen nach RFC 8291 für das Gerät verschlüsselt und immer gleich lang.

## Konsequenzen

- Neuer Empfänger: der Zustelldienst des Browsers (Apple, Google, Mozilla oder Microsoft). Er sieht die Adresse des Geräts, den Zeitpunkt und dass die Mitteilung von Symptide kommt, aber weder Mittel noch Person. Das gehört in die Datenschutzerklärung (Issue #2).
- Der Server schreibt nur an die Adressen dieser Dienste und nur, solange die Anmeldung auf dem Gerät gilt. Abmelden beendet auch die Mitteilungen.
- Der Schlüssel, mit dem sich der Server ausweist, entsteht von selbst und liegt in der Datenbank, je Umgebung ein eigener. Niemand muss ihn eintragen. Geht er verloren, muss man die Mitteilungen auf jedem Gerät aus- und wieder einschalten.
- Wo das Gerät Knöpfe in Mitteilungen zeigt (etwa Android), hat die Mitteilung den Knopf „Erledigt“, aber nur, wenn genau eine Erinnerung wartet und kein Eintrag dazugehört. Das Wort verrät nichts über ein Mittel. Die Mitteilung trägt dafür Kennung, Uhrzeit und Tag der Erinnerung (verschlüsselt wie der Rest, kein Name). Abgehakt wird in der App, sobald sie offen und entsperrt ist, mit „Rückgängig“ wie sonst, und nur genau diese Erinnerung: Ist inzwischen die nächste Uhrzeit dran, stehen die Karten da. Der Wunsch kommt nur als Nachricht des Service Workers an, nie über die Adresse, die jede fremde Seite verlinken könnte.
- Die Uhrzeit gilt in der Zeitzone des Geräts, wie sie beim letzten Öffnen war.
- Eine Mitteilung kann sich verspäten oder ausbleiben, etwa ohne Netz. Für lebenswichtige Mittel ist das kein Ersatz für einen Wecker.
- Im kostenlosen Tarif hat ein Lauf 10 ms Rechenzeit und 50 Anfragen nach außen. Für viele Personen reicht das nicht.
- Schaltet man den Privatmodus ein, steht die Anzeige wieder auf „Privat“.

## Alternativen

- Nur in der App erinnern: ohne neuen Empfänger, erinnert aber nicht, wenn man nicht daran denkt.
- E-Mail: braucht die Adresse der Person und einen weiteren Dienst, der den Inhalt lesen kann.
- Kalenderdatei mit Terminen: kennt die Einträge nicht, erinnert also auch nach dem Einnehmen, und das Mittel steht im Kalender.
