@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js is required. Please install Node.js from https://nodejs.org/
  pause
  exit /b 1
)
node.exe "%~dp0preview.mjs" --open
if errorlevel 1 pause
