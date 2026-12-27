# ADR-0012: GitHub Actions deployt dev und prod, nicht mehr Cloudflare

Status: **Vorgeschlagen** · 2026-12-27 · Issue [#24](https://github.com/trashures/symptide/issues/24)

## Kontext

Die Regel aus [ADR-0004](0004-dev-und-prod-mit-versionen.md) bleibt: Jeder Merge geht auf dev, prod bekommt nur Versionen. Bisher stellt Cloudflare Workers Builds beides online, prod über den Branch `live`. Ein Release kann dabei in GitHub grün sein, obwohl der Build bei Cloudflare scheitert. Unslip und Discipals deployen schon mit GitHub Actions.

## Entscheidung

GitHub Actions deployt dev und prod, mit demselben Ablauf wie bei Unslip. Nach jedem Deploy prüft der Lauf, ob die neue Version antwortet. Der Branch `live` entfällt. Das ersetzt den Weg über Workers Builds aus ADR-0004.

## Konsequenzen

- Ein Ablauf für alle drei Apps, und ein Release ist erst grün, wenn die Version auf prod läuft.
- Zurückrollen geht über `deploy` mit einer älteren Version, auch mit denen von vor der Umstellung.
- GitHub hält dafür ein Cloudflare-Token als Repo-Secret. Bisher brauchte es dort keins.

## Alternativen

- Bei Workers Builds bleiben und nur eine Prüfung ergänzen: der Lauf in GitHub müsste auf Cloudflare warten, und der Sonderweg bliebe.
- Unslip und Discipals auf Workers Builds umstellen: ohne Migrationen vor dem Deploy und ohne Prüfung danach.
