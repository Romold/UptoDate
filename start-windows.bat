@echo off
rem Double-click this file to start UptoDate on Windows.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js is not installed, so the site will open straight from this folder instead.
  echo   That works fine. To use the local server, install Node.js LTS from https://nodejs.org
  echo.
  start "" "%~dp0index.html"
  pause
  exit /b 0
)
node server.js --open
pause
