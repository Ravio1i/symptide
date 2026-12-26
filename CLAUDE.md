# CLAUDE.md

Symptide, Aufbau und Betrieb: siehe `README.md`. Texte, Kommentare und Commits auf Deutsch.

- Änderungen über einen Branch und Pull Request, übernommen per Squash-Merge. Der PR-Titel wird die Commit-Nachricht und muss ein Conventional Commit sein, daraus entstehen Version und Änderungsliste.
- `feat:` neue Funktion (Minor), `fix:` Fehler behoben (Patch), `perf:` schneller (Patch), `feat!:` oder `BREAKING CHANGE:` im Text Bruch (Major). `docs`, `chore`, `ci`, `test`, `refactor`, `style`, `build` lösen kein Release aus. Der Titel steht so in der Änderungsliste, also für Nutzer verständlich schreiben, z. B. `feat(kalender): nächste Periode als Spanne`.
- Die Version steht nur im Git-Tag. `<meta name="version" content="">` in `public/index.html` bleibt auf `main` leer, nichts von Hand eintragen. Der Branch `live` gehört dem Workflow `release`, nie selbst darauf schreiben.
- `main` geht sofort auf Dev (`dev.symptide.workers.dev`, eigene Datenbank), Prod (`app.symptide.workers.dev`, echte Einträge) erst mit einem Release. Ein Release startet nur, wenn der Inhaber es will.
- Neue Bindungen in `wrangler.jsonc` immer auch unter `env.dev` eintragen, eine Umgebung erbt sie nicht.
