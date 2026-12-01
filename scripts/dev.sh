#!/usr/bin/env sh
# YUZU dev server on port 3100 (Git Bash). C: is full, so caches live on F:.
export PATH="/f/.npm-global:$PATH"
export npm_config_cache=f:/.npm-cache TEMP=f:/.tmp TMP=f:/.tmp
cd "$(dirname "$0")/.." || exit 1
( sleep 8; explorer.exe "http://localhost:3100" >/dev/null 2>&1 ) &
exec npm run dev -- --port 3100
