#!/usr/bin/env bash
# Stellt den Stand auf Dev (dev.symptide.workers.dev). Läuft nur im Build von Cloudflare, weil es Dateien ändert:
# In den Einstellungen steht dann "dev+<Commit>", und die App heißt "Symptide Dev", damit man sie nicht verwechselt.
set -euo pipefail
[ -n "${WORKERS_CI:-}" ] || { echo "Nur für den Build bei Cloudflare. Lokal: npm run dev" >&2; exit 1; }
sed -i "s|<meta name=\"version\" content=\"\">|<meta name=\"version\" content=\"dev+${WORKERS_CI_COMMIT_SHA:0:7}\">|; s|<title>Symptide</title>|<title>Symptide Dev</title>|; s|\(apple-mobile-web-app-title\" content=\"Symptide\)\"|\1 Dev\"|" public/index.html
sed -i 's|name":"Symptide"|name":"Symptide Dev"|g' public/manifest.webmanifest
npx wrangler deploy --env dev "$@"
