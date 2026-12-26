# ADR-0004: Dev bekommt jeden Merge, prod nur Releases

Status: **Angenommen** · 2026-12-25

## Kontext

Ein fehlerhafter Stand soll nie direkt echte Einträge treffen, und es soll klar sein, welche Version läuft.

## Entscheidung

Jeder Merge auf `main` geht auf Dev, veröffentlicht von Cloudflare Workers Builds. Prod bekommt nur Versionen `vX.Y.Z` über den Branch `live`, den der Workflow `release` schreibt. Dev und prod haben getrennte Datenbanken.

## Konsequenzen

- PR-Titel müssen Conventional Commits sein, daraus entstehen Version und Änderungsliste.
- Zurückrollen geht mit einer älteren Version, die Datenbank geht dabei nicht zurück. Das Schema darf deshalb nur wachsen.

## Alternativen

- Deploy von Hand: niemand sieht, was läuft, und Tests lassen sich überspringen.
- Jeder Merge direkt auf prod: zu riskant bei echten Daten.
