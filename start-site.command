#!/bin/bash
# macOS: double-click this file. Serves the site on localhost so the browser never reads files from Documents directly.
cd "$(dirname "$0")" || exit 1
exec python3 serve.py
