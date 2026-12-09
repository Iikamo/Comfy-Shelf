#!/usr/bin/env sh
# Usage: ./run_shelf.sh /path/to/ComfyUI     (or put the options in config.json)
cd "$(dirname "$0")" || exit 1
PY="${PYTHON:-python3}"
if [ -f config.json ]; then
  exec "$PY" run_shelf.py --config config.json "$@"
elif [ -z "$1" ]; then
  echo "Usage: ./run_shelf.sh /path/to/ComfyUI"
  echo "   or: cp config.example.json config.json and edit it"
  exit 1
else
  exec "$PY" run_shelf.py --comfy-dir "$@"
fi
