#!/bin/bash
# run_pipeline.sh
# Thin wrapper so cron (which runs with a minimal environment/PATH)
# reliably finds Node and runs the pipeline from the right directory.

# Resolve the directory this script lives in, so cron can call it from anywhere.
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR" || exit 1

# Adjust this if node lives elsewhere (check with: which node)
NODE_BIN=$(command -v node)

if [ -z "$NODE_BIN" ]; then
  echo "$(date -u +"%Y-%m-%dT%H:%M:%SZ") node not found on PATH" >> "$DIR/logs/pipeline.log"
  exit 1
fi

"$NODE_BIN" "$DIR/wrapper.js" >> "$DIR/logs/pipeline.log" 2>&1
