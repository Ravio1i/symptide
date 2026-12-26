#!/usr/bin/env bash
# Schreibt den Stand eines Release-Tags auf den Branch `live`: werkzeug/live.sh v1.2.0
# Dabei kommt die Version in public/index.html, die App zeigt sie in den Einstellungen. .github/workflows bleibt weg,
# weil das Token eines Workflows keine Workflow-Dateien schreiben darf. Der Rest von .github muss mit, Cloudflare lässt
# vor dem Veröffentlichen die Tests laufen, und die brauchen ihn. Der Arbeitsordner bleibt unberührt.
set -euo pipefail
tag=${1:-}
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Tag wie v1.2.0 angeben" >&2; exit 1; }
stand=$(git rev-parse -q --verify "refs/tags/$tag^{commit}") || { echo "$tag gibt es nicht" >&2; exit 1; }

leer='<meta name="version" content="">'
html=$(git show "$stand:public/index.html"; echo x); html=${html%x}
[[ "$html" == *"$leer"* ]] || { echo "In public/index.html fehlt $leer" >&2; exit 1; }
blob=$(printf %s "${html/"$leer"/"<meta name=\"version\" content=\"${tag#v}\">"}" | git hash-object -w --stdin)

ordner=$(mktemp -d); trap 'rm -rf "$ordner"' EXIT
export GIT_INDEX_FILE=$ordner/index
git read-tree "$stand"
git rm -rqf --cached --ignore-unmatch .github/workflows
git update-index --cacheinfo "100644,$blob,public/index.html"
baum=$(git write-tree)

eltern=()
if [ -n "$(git ls-remote origin refs/heads/live)" ]; then
  git fetch -q origin refs/heads/live
  eltern=(-p "$(git rev-parse FETCH_HEAD)")
fi
export GIT_AUTHOR_NAME='github-actions[bot]' GIT_AUTHOR_EMAIL='41898282+github-actions[bot]@users.noreply.github.com'
export GIT_COMMITTER_NAME=$GIT_AUTHOR_NAME GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL
neu=$(git commit-tree "$baum" "${eltern[@]}" -m "$tag" -m "Stand $stand")
git push -q origin "$neu:refs/heads/live"
echo "live steht auf $tag"
