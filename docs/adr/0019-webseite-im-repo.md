# ADR-0019: Die Webseite liegt im Repo der App, Name und Anschrift kommen erst beim Deploy hinein

Status: **Vorgeschlagen** · 2026-12-27 · Issue #2

## Kontext

Symptide braucht eine öffentliche Seite unter `get.sympti.de` mit Impressum und Datenschutzerklärung. Das Repo ist öffentlich, Name und Anschrift gehören nicht hinein.

## Entscheidung

Die Seite liegt in `website/` und läuft als eigener Worker `website`. Im Repo stehen nur Platzhalter, `deploy/webseite.mjs` setzt die Angaben aus dem Secret `IMPRESSUM` ein. Sie geht mit jedem Merge auf `main` online, nur unter `get.sympti.de`. Eine Webseite auf Dev und Adressen auf workers.dev gibt es nicht.

## Konsequenzen

- Datenschutzerklärung und App ändern sich im selben Pull Request. Die Erklärung ist der App auf Prod bis zum nächsten Release voraus und muss darum für beide Stände stimmen.
- Eine Änderung an der Webseite ist sofort öffentlich und lässt sich vorher nur lokal ansehen.
- Oben läuft das Startbild der App. `public/start.js` gibt es nur einmal, der Deploy kopiert es in die Webseite. Ändert sich das Bild in der App, ändert es sich auch dort.
- Vor einem Deploy der App auf Prod prüft `deploy/webseite-stand.sh`, dass die laufende Webseite mindestens so neu ist. Sonst geht die App nicht online.
- Zurückrollen der App lässt die Webseite, wie sie ist.
- Die Adresse hängt im Dashboard am Worker (wie in ADR-0015), das Token im Repo braucht keine Rechte an der Domain.

## Alternativen

- Erst mit dem Release online (so bis 2026-12-28): Erklärung und App passen von selbst zusammen, aber jede Textkorrektur wartet auf ein Release der App.
- Im privaten Repo der Trashures-Webseite: Die Anschrift könnte im Text stehen, aber App und Erklärung lägen getrennt und könnten auseinanderlaufen.
- Dateien im Worker der App: ein Worker weniger, aber die Seite hinge an Adressen und Regeln der App.
