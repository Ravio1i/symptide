#!/usr/bin/env bash
# Ist der Titel des Pull Requests ein Conventional Commit? Beim Squash-Merge wird er zur Commit-Nachricht, daraus
# rechnet semantic-release die Version. Liest $TITLE (fremder Text, nie als Workflow-Ausdruck einsetzen) und gibt ihn nicht aus.
set -euo pipefail
export LC_ALL=C
types='feat|fix|perf|revert|docs|chore|ci|test|refactor|style|build'
pattern="^($types)(\\([a-z0-9._-]+\\))?!?: .+"
if [[ ! "${TITLE:-}" =~ $pattern ]]; then
  echo "::warning title=PR-Titel::erwartet \"typ: Text\" oder \"typ(bereich): Text\", mit ! vor dem Doppelpunkt bei einem Bruch, typ aus ${types//|/, }. Bitte vor dem Merge ändern, daraus entsteht die Version"
  exit 1
fi
