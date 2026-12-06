#!/bin/bash
cd -- "$(dirname -- "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Instalá Node.js 22 o posterior desde https://nodejs.org/ y abrí nuevamente este archivo."
  read -r -p "Presioná Enter para cerrar. "
  exit 1
fi
node server.mjs --open
