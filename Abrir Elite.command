#!/bin/zsh
cd -- "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
  python3 server.py --open
else
  echo 'Se necesita Python 3 para iniciar. También podés usar Live Server en VS Code.'
  read -r '?Presioná Enter para cerrar.'
fi
