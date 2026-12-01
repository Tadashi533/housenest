@echo off
setlocal
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
composer update --with-all-dependencies
if errorlevel 1 (
  echo Composer did not complete. Check the error above.
  pause
  exit /b 1
)
php scripts\prepare.php
if errorlevel 1 (
  pause
  exit /b 1
)
php doctor.php --db
if errorlevel 1 (
  echo Finish configuring MySQL and the PHP extensions above.
  pause
  exit /b 1
)
echo Backend setup complete. You can now run start.cmd.
pause
