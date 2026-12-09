#!/bin/sh
cd "$(dirname "$0")/application" || exit 1

if command -v node >/dev/null 2>&1; then
  EXIT_PROJECT_NODE="$(command -v node)"
else
  EXIT_PROJECT_NODE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
fi

if [ ! -x "$EXIT_PROJECT_NODE" ]; then
  echo 'Node.js is missing. Install Node.js 22.12 or newer, then try again.'
  printf 'Press Return to close. '
  read -r EXIT_PROJECT_REPLY
  exit 1
fi

"$EXIT_PROJECT_NODE" launch.mjs
EXIT_PROJECT_STATUS=$?
if [ "$EXIT_PROJECT_STATUS" -ne 0 ]; then
  printf 'Press Return to close. '
  read -r EXIT_PROJECT_REPLY
fi
exit "$EXIT_PROJECT_STATUS"
