#!/bin/sh
cd "$(dirname "$0")/application" || exit 1

EXIT_PROJECT_NODE="$(command -v node)"
case "$EXIT_PROJECT_NODE" in
  ""|*/ChatGPT.app/Contents/Resources/node)
    EXIT_PROJECT_BUNDLED_NODE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
    if [ -x "$EXIT_PROJECT_BUNDLED_NODE" ]; then
      EXIT_PROJECT_NODE="$EXIT_PROJECT_BUNDLED_NODE"
    fi
    ;;
esac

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
