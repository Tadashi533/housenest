@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Please run npm ci in the HouseNest project first.
  pause
  exit /b 1
)
npm run dev
