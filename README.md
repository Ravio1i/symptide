# Symptide

[![Lizenz: AGPL-3.0](https://img.shields.io/badge/Lizenz-AGPL--3.0-blue)](LICENSE) [![Sponsern](https://img.shields.io/badge/Sponsern-GitHub-ea4aaa)](https://github.com/sponsors/Ravio1i)

*Symptoms, meals, medication and cycle on one timeline. An installable web app on Cloudflare Workers, in German and English.*

Symptome, Gefühle, Medikamente, Stuhlgang, Mahlzeiten und Sex auf einem Zeitstrahl, dazu ein optionaler Zyklus, der den Himmel färbt. Installierbare PWA, läuft als ein Cloudflare Worker mit D1-Datenbank (EU).

- `public/` App ohne Build-Schritt, `src/worker.js` Server
- `public/zyklus.js` Phasenrechnung (Eisprung etwa 14 Tage vor der nächsten Periode, Länge aus den letzten Zyklen). Eine Schätzung, nicht zur Verhütung
- `public/rueckblick.js` zählt Woche und Zyklus aus. `zeilen` und `ausblick` dürfen an die KI, `bild` ist nur für die Zeichnung in der App
- `public/muster.js` sucht Zusammenhänge zwischen allen Arten von Einträgen für den Rückblick (gleicher Tag, Tag danach, bis 12 Stunden nach Essen oder Medikament, Zyklus, Wochentag, Tageszeit). Läuft nur auf dem Gerät, nichts davon geht an die KI. Regeln gegen Zufallsfunde stehen in ADR-0011
- `public/daten.js` Auswahl, Farben, Texte. `public/bristol.js` wird mit `node werkzeug/bristol.mjs > public/bristol.js` gebaut
- `public/wellen.js` zeichnet die Wellen der Timeline: eine je Tag und das Meer unter „Jetzt“
- `public/wissen.js` Texte zu Symptomen und Gefühlen mit Quellen und Lesedatum, fest im Code und nie von der KI. Neues Symptom in `daten.js` heißt auch neuer Text hier, ein Test prüft das
- `public/schwanger.js` Schwangerschaftsmodus: Wochen, Vorsorge, Warnhinweise nach dem Eintragen und Texte, fest im Code. Gespeichert in `meta/schwanger` (`lauf` solange er an ist, danach `vorbei`, damit die Zeit nicht als Zyklus zählt). Woche und Termin gehen nie an die KI, der Server sperrt im Modus die Empfehlungen. Die Texte sind nicht ärztlich geprüft
- `public/gesagt.js` deutet gesprochene Zeiten, den Typ der Verdauung und Angaben zum Sex. Zum freien Sprechen hält man das Mikrofon oder tippt es zweimal an. Dabei geht die Aufnahme direkt an Mistral (`POST /ton`, Voxtral über den EU-Zugang, braucht das Secret `MISTRAL_KEY` je Umgebung), der Text danach an Mistral auf Workers AI (`POST /frei`), beides nur nach eigenem Einschalten. Der Server speichert davon nichts, verwirft alles ohne Beleg im Text, und die App zeigt es vor dem Eintragen
- `public/sprache.js` und `public/englisch.js`: Deutsch und Englisch, je Person umschaltbar (`meta/sprache`). Gespeichert werden immer die deutschen Namen, übersetzt wird beim Anzeigen. Neuer Text in der Oberfläche steht in ``T`…` `` und bekommt eine Zeile in `englisch.js`, ein Test prüft das. Die englischen Regeln für die KI und das freie Sprechen stehen in `src/englisch.js`. Die englischen Gesundheitstexte sind eigene Übersetzungen und nicht ärztlich geprüft
- `public/fahrt.js` Drift: Fahrt durch die eigene Vergangenheit, über den Knopf unten links in der Timeline. Gezeichnet als Gezeiten: jeder Tag ist eine Welle, ihre Höhe ist der Aufruhr des Tages (`DATEN.aufruhr` in `daten.js`, aus Stimmung, Beschwerden und schweren Gefühlen): ruhige Tage sind flach und glatt, heftige hoch und kabbelig mit Gischt. Der Kamm trägt die Farbe des Gefühls. Eine Leinwand ohne fremde Bibliothek, `baue()` legt die Strecke fest und ist getestet
- `public/schloss.js` Privatmodus, je Gerät in den Einstellungen: Die App öffnet sich nur mit Fingerabdruck, Gesicht oder Bildschirmsperre (Passkey, auf dem Gerät geprüft, geht ohne Netz). Gesperrt wird beim Öffnen und nach einer Minute im Hintergrund. Ersatz ist der Zugangscode, er schaltet den Modus aus. Ein Sichtschutz, keine Verschlüsselung, siehe ADR-0010
- `public/store.js` Einträge liegen auf dem Server und als Kopie auf dem Gerät, ohne Netz wird gesammelt. Geladen werden die letzten 5000 Einträge, der Download in den Einstellungen enthält alle
- Die Timeline lässt sich um die Zeitlinie drehen (seitlich wischen oder die Spaltenköpfe antippen). Vorn steht alles, die anderen Seiten zeigen je eine Dimension links und rechts: Essen und Trinken, Medizin und Verdauung, Stimmung und Gefühl. Alles andere bleibt als Punkt auf der Linie. Welche Art wohin gehört, steht in `DATEN.seiten` und `DATEN.ort`. Die gedrehten Seiten lassen sich in den Einstellungen einzeln abschalten (`meta/seiten`, etwa `{ essen: false }`)
- Zuletzt Gegessenes und Genommenes kommt aus den Einträgen selbst, dafür gibt es keinen eigenen Speicher
- `npm run dev` startet lokal, `npm test` prüft Zyklus, Schwangerschaft, Rückblick, Wissen, Sprache und Server
- Zwei Umgebungen in `wrangler.jsonc`, veröffentlicht von Cloudflare Workers Builds, jeweils erst nach bestandenem `npm test`:
  - **Dev** `dev.symptide.workers.dev`: jede Änderung auf `main`, sofort. Worker `dev`, Deploy command `npm run deploy:dev`, eigene Datenbank `symptide-dev`, nur erfundene Einträge. Die App heißt dort „Symptide Dev“
  - **Prod** `app.symptide.workers.dev`: der Branch `live`, also nur nach einem Release. Worker `app`, Deploy command `npx wrangler deploy`, Datenbank `symptide` mit den echten Einträgen. Von Hand: `npm run deploy`
  - Vorschau für andere Zweige ist aus. Tabellen legt der Server selbst an
- Release: GitHub, Actions, Workflow `release`, Run workflow. semantic-release liest die Commits seit dem letzten Tag (Conventional Commits, siehe `CLAUDE.md`), setzt den Tag `vX.Y.Z` und legt das GitHub-Release mit Änderungsliste an. `dry_run` zeigt nur, was käme. Danach schreibt `werkzeug/live.sh` den Stand mit eingetragener Version auf den Branch `live`, Cloudflare stellt ihn auf Prod. Die App zeigt sie unten in den Einstellungen. Zurück auf eine frühere Version: `live_for_tag` mit deren Tag
- Bindungen nur in `wrangler.jsonc` ändern, neue Bindungen auch unter `env.dev`, das nächste Veröffentlichen überschreibt Änderungen im Dashboard
- Anmeldung: Wer die App nutzt, steht nur in der Tabelle `personen`, nie im Repo: `INSERT INTO personen(id, name, start) VALUES('…', '…', '<SHA-256 des Startcodes, base64url>')`. Das wirkt sofort, ohne Release. Der Startcode geht genau einmal und wird dabei durch einen eigenen Code ersetzt, danach reicht ein Passkey. Code verloren: Zeile der Person in `codes` löschen und in `personen` einen neuen `start` eintragen. Lokal geht das mit `npx wrangler d1 execute DB --local --command "…"`
- Einträge aus der Rücken-App Unslip kommen über `POST /api/unslip` mit einem Schlüssel (Secret `UNSLIP_KEY`, gleicher Wert wie `SYMPTIDE_KEY` in Unslip). Er darf nur `log/unslip-…` der Person mit `unslip = 1` in `personen` schreiben und löschen, lesen darf er nichts. Schmerz wird zum Symptom „Rückenschmerzen“, Einheiten bekommen die Art `unslip`. In den Einstellungen abschaltbar (`meta/unslip` `an`): Dann nimmt der Server nichts an und die App blendet Vorhandenes aus. Ganz abschalten: Secret löschen
- Gesundheitsdaten und Codes gehören nicht in dieses Repository

Schrift: Inter, SIL Open Font License (`licenses/Inter-OFL.txt`), auf deutsche Zeichen und die Stärken 500 bis 600 verkleinert. Icons: `node werkzeug/icons.mjs`.

## Mitmachen

Fragen und Ideen gehören in die [Discussions](https://github.com/Ravio1i/symptide/discussions), Fehler in die [Issues](https://github.com/Ravio1i/symptide/issues/new/choose). Wie du mitentwickelst, steht in [CONTRIBUTING.md](CONTRIBUTING.md), der Umgang miteinander im [Verhaltenskodex](CODE_OF_CONDUCT.md). Sicherheitslücken bitte vertraulich melden, siehe [SECURITY.md](SECURITY.md). Wenn dir die App hilft, freue ich mich über [Unterstützung](https://github.com/sponsors/Ravio1i).

Symptide ersetzt keine ärztliche Beratung, die Texte zur Gesundheit sind noch nicht ärztlich geprüft. Bei starken oder neuen Beschwerden bitte ärztlich abklären lassen.

## Lizenz

Copyright 2026 Luka (@Ravio1i) und Beitragende. [AGPL-3.0-only](LICENSE). Die Lizenz gibt kein Recht, unter dem Namen dieser App aufzutreten. Die Schrift Inter steht unter der SIL Open Font License (`licenses/Inter-OFL.txt`).
