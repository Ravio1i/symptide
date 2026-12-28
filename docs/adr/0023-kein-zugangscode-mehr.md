# ADR-0023: Symptide kennt keinen Zugangscode mehr, ins Konto führen Apple, Google und E-Mail

Status: **Vorgeschlagen** · 2026-12-28 · Issue #4

## Kontext

Der Zugangscode stammt aus der Zeit, als der Betreiber jede Person von Hand eintrug. Seit ADR-0017 gibt es Google, Apple und den Code per E-Mail. Beides nebeneinander machte die Anmeldeseite voll, und „Code“ hieß dort zweierlei. Den Zugangscode sollte man außerdem selbst aufbewahren, was in der Praxis schiefging.

## Entscheidung

Zugangscode und Startcode entfallen ganz, in der App und auf dem Server. Die Anmeldeseite zeigt Apple, Google und E-Mail gleich groß, den Passkey kleiner darunter. Damit ändert sich an ADR-0017 und ADR-0010 nur der Zugangscode, der dort noch als Weg und als Ersatz genannt ist.

## Konsequenzen

- Der letzte verbundene Weg lässt sich nie trennen. Ein Passkey zählt dabei nicht, denn mit dem Gerät wäre auch das Konto weg.
- Konten von früher haben noch keinen Weg. Wer angemeldet ist, bleibt es. Einstellungen und Abmelden weisen darauf hin, einen zu verbinden. Wer abgemeldet ist und auch keinen Passkey hat, kommt nicht mehr in das alte Konto.
- Vor dem nächsten Release müssen deshalb die Secrets für die Anmeldung auf Prod stehen, sonst bliebe dort nur der Passkey.
- Neue Personen kommen nur noch über `KONTEN_OFFEN=1` hinein, von Hand anlegen geht nicht mehr.
- Die Tabelle `codes` und das Feld `start` bleiben, damit das Zurückrollen geht. Niemand liest sie mehr. Geleert werden sie erst, wenn das nicht mehr nötig ist.

## Alternativen

- Zugangscode nur auf der Anmeldeseite verstecken: Der Server müsste ihn weiter prüfen, und niemand fände ihn mehr.
- Auch den Passkey entfernen: Er geht ohne Postfach und ohne fremden Anbieter und ist für manche Konten von früher der einzige Weg.
