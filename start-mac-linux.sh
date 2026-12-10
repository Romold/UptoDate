#!/bin/sh
# Start UptoDate on macOS or Linux. Run from a terminal with:  sh start-mac-linux.sh
cd "$(dirname "$0")" || exit 1
if command -v node >/dev/null 2>&1; then
  exec node server.js --open
fi
echo ""
echo "  Node.js is not installed, so the site will open straight from this folder instead."
echo "  To use the local server, install Node.js LTS from https://nodejs.org"
echo ""
if command -v open >/dev/null 2>&1; then open index.html; else xdg-open index.html; fi
