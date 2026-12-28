# ADR-0019: Die Webseite liegt im Repo der App, Name und Anschrift kommen erst beim Deploy hinein

Status: **Vorgeschlagen** · 2026-12-27 · Issue #2

## Kontext

Symptide braucht eine öffentliche Seite unter `get.sympti.de` mit Impressum und Datenschutzerklärung. Das Repo ist öffentlich, Name und Anschrift gehören nicht hinein.

## Entscheidung

Die Seite liegt in `website/` und läuft als eigener Worker `website`. Im Repo stehen nur Platzhalter, `deploy/webseite.mjs` setzt die Angaben aus dem Secret `IMPRESSUM` ein. Sie geht mit jedem Release vor der App online, nur unter `get.sympti.de`. Eine Webseite auf Dev und Adressen auf workers.dev gibt es nicht.

## Konsequenzen

- Datenschutzerklärung und App ändern sich im selben Pull Request und gehen im selben Release online.
- Eine Änderung an der Webseite kommt erst mit einem Release online und lässt sich vorher nur lokal ansehen. Scheitert ihr Deploy, zeigt sich das erst dort.
- Oben läuft das Startbild der App. `public/start.js` gibt es nur einmal, der Deploy kopiert es in die Webseite. Ändert sich das Bild in der App, ändert es sich auch dort.
- Fehlt das Secret oder scheitert die Webseite, geht auch die App nicht online.
- Zurückrollen setzt auch die Webseite zurück, außer auf Versionen, die noch keine hatten.
- Die Adresse hängt im Dashboard am Worker (wie in ADR-0015), das Token im Repo braucht keine Rechte an der Domain.

## Alternativen

- Im privaten Repo der Trashures-Webseite: Die Anschrift könnte im Text stehen, aber App und Erklärung lägen getrennt und könnten auseinanderlaufen.
- Dateien im Worker der App: ein Worker weniger, aber die Seite hinge an Adressen und Regeln der App.
