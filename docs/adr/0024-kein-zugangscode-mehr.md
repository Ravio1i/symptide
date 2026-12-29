# ADR-0024: Symptide kennt keinen Zugangscode mehr, ins Konto führen Apple, Google und E-Mail

Status: **Vorgeschlagen** · 2026-12-28 · Issue #4

## Kontext

Der Zugangscode stammt aus der Zeit, als der Betreiber jede Person von Hand eintrug. Seit ADR-0017 gibt es Google, Apple und den Code per E-Mail. Beides nebeneinander machte die Anmeldeseite voll, und „Code“ hieß dort zweierlei. Den Zugangscode sollte man außerdem selbst aufbewahren, was in der Praxis schiefging.

## Entscheidung

Zugangscode und Startcode entfallen, neue gibt es nicht mehr. Bis alle Konten von früher einen Weg verbunden haben, melden vorhandene Codes noch an: ein kleiner Knopf unter den anderen, nur solange die Datenbank einen Code kennt. Ein Startcode gilt dabei nur, solange kein Weg verbunden ist. Danach fällt auch das weg, in der App und auf dem Server. Die Anmeldeseite zeigt Apple, Google und E-Mail gleich groß, den Passkey kleiner darunter. Damit ändert sich an ADR-0017 und ADR-0010 nur der Zugangscode, der dort noch als Weg und als Ersatz genannt ist.

Nachtrag 2026-12-29: Der Übergang ist zu Ende, `POST /code` und der Knopf sind weg. Noch nicht alle Konten von früher hatten da einen Weg verbunden. Wer angemeldet ist, kann das in den Einstellungen nachholen.

## Konsequenzen

- Der letzte verbundene Weg lässt sich nie trennen. Ein Passkey zählt dabei nicht, denn mit dem Gerät wäre auch das Konto weg.
- Konten von früher haben noch keinen Weg. Wer angemeldet ist, bleibt es. Einstellungen und Abmelden weisen darauf hin, einen zu verbinden. Wer das bis zum Ende des Übergangs nicht tut, sich abmeldet und auch keinen Passkey hat, kommt nicht mehr in das alte Konto.
- Den Übergang beendet ein eigener Pull Request. Vorher auf Prod zählen, dass kein Konto mehr ohne verbundenen Weg ist.
- Neue Personen kommen nur noch über `KONTEN_OFFEN=1` hinein, von Hand anlegen geht nicht mehr.
- Die Tabelle `codes` und das Feld `start` bleiben, damit das Zurückrollen geht. Geleert werden sie erst, wenn nach dem Übergang auch das nicht mehr nötig ist.

## Alternativen

- Zugangscode sofort abschalten: Am 2026-12-28 hatte auf Prod noch kein Konto einen Weg verbunden, wer abgemeldet ist, wäre ausgesperrt.
- Zugangscode für immer behalten: Die Anmeldeseite bliebe voll, und der Code ginge weiter verloren.
- Auch den Passkey entfernen: Er geht ohne Postfach und ohne fremden Anbieter und ist für manche Konten von früher der einzige Weg.
