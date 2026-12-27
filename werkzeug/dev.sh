#!/usr/bin/env bash
# Nur für den Übergang: stellt Dev über Cloudflare Workers Builds, bis dort die Verbindung getrennt ist und
# .github/workflows/deploy.yml übernimmt (README, „Einmal einrichten“). Danach löschen, samt deploy:dev in package.json.
set -euo pipefail
[ -n "${WORKERS_CI:-}" ] || { echo "Nur für den Build bei Cloudflare. Lokal: npm run dev" >&2; exit 1; }
deploy/stand.sh dev "dev+${WORKERS_CI_COMMIT_SHA:0:7}"
npx wrangler deploy --env dev "$@"
