# ADR-0015: Die App läuft unter der eigenen Adresse app.sympti.de

Status: **Vorgeschlagen** · 2026-12-27 · Issue #39

## Kontext

Prod lief unter `app.symptide.workers.dev`, einer Adresse von Cloudflare. Passkeys, Privatmodus, Mitteilungen, das Symbol auf dem Home-Bildschirm und die Kopie auf dem Gerät hängen an der Adresse und lassen sich nicht mitnehmen. Je mehr Personen die App nutzen, desto teurer wird ein Wechsel, noch sind es sehr wenige.

## Entscheidung

Die App läuft unter `app.sympti.de`, Dev nur noch unter `dev.sympti.de`. `sympti.de` bleibt frei für eine Startseite. Gewechselt wird direkt, ohne Hinweis in der App: Jede Person meldet sich dort einmal mit ihrem Zugangscode an. Die alte Adresse zeigt vorerst auf denselben Worker und dieselbe Datenbank.

## Konsequenzen

- Einträge ziehen nicht um, sie liegen schon auf dem Server. Nur was ein Gerät noch nicht gesendet hat, liegt allein auf der alten Adresse.
- Wer seinen Code nicht mehr hat, erstellt auf der alten Adresse einen neuen, solange er dort angemeldet ist.
- Passkeys gelten nur für `app.sympti.de`, nicht für andere Seiten unter `sympti.de`. Dev und Prod teilen auch keine Cookies (`__Host-`), und der Server lehnt schreibende Anfragen von einer anderen Adresse ab.
- Unslip schreibt weiter an die alte Adresse und muss umgestellt sein, bevor sie abgeschaltet wird.
- Die Domain hängt im Dashboard am Worker, nicht in `wrangler.jsonc`. Das Token im Repo braucht so keine Rechte an der Domain.

## Alternativen

- `sympti.de` ohne `app`: Eine Startseite käme später auf dieselbe Adresse wie die App, oder alle müssten noch einmal umziehen.
- Alte Adresse sofort abschalten oder weiterleiten: Nicht gesendete Einträge wären nicht mehr erreichbar, und wer keinen Code hat, käme nicht mehr hinein.
- Alte Passkeys auf der neuen Adresse zulassen (Related Origin Requests): Sie hingen für immer an der alten Adresse, und nicht jeder Browser kann es.
