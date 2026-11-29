#!/bin/sh
# Linux: run "sh start-site.sh" (or make it executable and double-click). Needs Python 3.
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then exec python3 serve.py; else exec python serve.py; fi
