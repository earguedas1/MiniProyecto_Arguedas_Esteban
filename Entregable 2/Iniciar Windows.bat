@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instala Node.js 22 o posterior desde https://nodejs.org/ y abre nuevamente este archivo.
  pause
  exit /b 1
)
node server.mjs --open
pause
