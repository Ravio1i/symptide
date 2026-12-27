# ADR-0015: Die App zieht auf die eigene Adresse app.sympti.de

Status: **Vorgeschlagen** · 2026-12-27 · Issue #39

## Kontext

Prod läuft unter `app.symptide.workers.dev`, einer Adresse von Cloudflare. Passkeys, Privatmodus, Mitteilungen, das Symbol auf dem Home-Bildschirm und die Kopie auf dem Gerät hängen an der Adresse und lassen sich nicht mitnehmen. Je mehr Personen die App nutzen, desto teurer wird ein Wechsel.

## Entscheidung

Die App läuft unter `app.sympti.de`, `sympti.de` bleibt frei für eine Startseite. Beide Adressen zeigen auf denselben Worker und dieselbe Datenbank und laufen parallel, bis alle umgezogen sind. Der Wechsel geht über den vorhandenen Zugangscode, an der Anmeldung ändert sich nichts. Die alte Adresse erklärt ihn in der App.

## Konsequenzen

- Einträge ziehen nicht um, sie liegen schon auf dem Server. Nur was ein Gerät noch nicht gesendet hat, liegt allein auf der alten Adresse. Der Hinweis zeigt darum an, ob alles gespeichert ist.
- Wer seinen Code nicht mehr hat, erstellt auf der alten Adresse einen neuen, solange er dort angemeldet ist.
- Passkeys gelten nur für `app.sympti.de`, nicht für andere Seiten unter `sympti.de`.
- Unslip schreibt weiter an die alte Adresse und muss umgestellt sein, bevor sie abgeschaltet wird.
- Die Domain hängt im Dashboard am Worker, nicht in `wrangler.jsonc`. Das Token im Repo braucht so keine Rechte an der Domain.

## Alternativen

- `sympti.de` ohne `app`: Eine Startseite käme später auf dieselbe Adresse wie die App, oder alle müssten noch einmal umziehen.
- Sofort weiterleiten: Nicht gesendete Einträge wären nicht mehr erreichbar, und wer keinen Code hat, käme nicht mehr hinein.
- Alte Passkeys auf der neuen Adresse zulassen (Related Origin Requests): Sie hingen für immer an der alten Adresse, und nicht jeder Browser kann es.
- Link, der die Anmeldung mitnimmt: bequemer, aber ein neuer Weg hinein, für einen einmaligen Umzug zu viel.
