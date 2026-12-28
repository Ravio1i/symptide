# ADR-0025: Unslip verbindet sich per Knopf über OAuth, jede Person hat einen eigenen Schlüssel

Status: **Vorgeschlagen** · 2026-12-28 · Issue [#91](https://github.com/trashures/symptide/issues/91)

## Kontext

Einträge aus Unslip kommen heute mit einem gemeinsamen Schlüssel (`UNSLIP_KEY`) für genau eine Person, die der Betreiber in beiden Datenbanken von Hand markiert. Andere können das nicht nutzen, und trennen kann nur der Betreiber. Es geht um Zugriff auf ein sehr intimes Tagebuch.

## Entscheidung

Unslip schickt weiter selbst (Push), verbunden wird per Knopf mit OAuth 2.0 (Einmalcode mit PKCE). Die Person startet in Unslip, meldet sich in Symptide an, stimmt zu und kommt zurück. Unslip bekommt einen eigenen Schlüssel für diese Person, der nur Einträge aus Unslip schreiben und löschen darf. Trennen geht in beiden Apps. Der gemeinsame Schlüssel gilt weiter, bis Unslip umgestellt ist.

## Konsequenzen

- Nach [RFC 9700](https://datatracker.ietf.org/doc/html/rfc9700) (gelesen am 2026-12-28): genau eine feste Rückkehradresse je Umgebung (`UNSLIP_ZIEL`), nur PKCE mit `S256`, ein Code gilt einmal und eine Minute. Code und Schlüssel stehen nur als SHA-256 in der Datenbank.
- Unslip muss `state` an die eigene Anmeldung binden. Sonst könnte jemand eine andere Person dazu bringen, ihr Tagebuch mit einem fremden Konto in Unslip zu verbinden. Das steht in der [Beschreibung](../connect-unslip.md).
- Der Schlüssel läuft nicht ab, damit nichts still aufhört. Wer ihn stiehlt, kann in dieses eine Konto Einträge aus Unslip schreiben oder sie löschen, bis die Person trennt, aber nichts lesen. An einen bestimmten Absender ist er nicht gebunden, was der RFC empfiehlt. Bei so engen Rechten ist uns das den Aufwand nicht wert.
- Je Person gibt es eine Verbindung zu Unslip, eine neue ersetzt die alte.
- Ohne Einwilligung geht kein Verbinden ([ADR-0020](0020-ohne-einwilligung-nur-auf-dem-geraet.md)). Der Widerruf trennt. Übertragene Einträge bleiben beim Trennen stehen.
- Unslip erfährt, dass die Person Symptide nutzt. Die Zustimmung und die Datenschutzerklärung sagen das.
- Ist Unslip umgestellt, entfallen `UNSLIP_KEY` und die Spalte `unslip` wird nicht mehr gebraucht, und die alte Adresse kann weg (#39).

## Alternativen

- Symptide fragt regelmäßig bei Unslip nach (Poll): langsamer, und Symptide bräuchte dort Leserechte.
- OpenID Connect: ist zum Anmelden da. Unslip soll nicht erfahren, wer die Person ist.
- Ein Geheimnis für Unslip zusätzlich zu PKCE: ein weiterer Wert, der in beiden Apps gepflegt werden muss. Die feste Rückkehradresse und PKCE sorgen schon dafür, dass nur Unslip den Code einlösen kann.
- Einen Schlüssel von Hand kopieren: fehleranfällig, und er läge in der Zwischenablage.
