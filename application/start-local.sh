#!/bin/sh
# Prefer a normal Node installation; support this computer's bundled Codex runtime.
cd "$(dirname "$0")" || exit 1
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
  echo 'Install Node.js 22.12+ and run pnpm install, then pnpm dev.'
  exit 1
fi
if [ ! -f node_modules/vite/bin/vite.js ]; then
  echo 'Dependencies are missing. Run pnpm install first.'
  exit 1
fi
exec "$EXIT_PROJECT_NODE" node_modules/vite/bin/vite.js --host 127.0.0.1
