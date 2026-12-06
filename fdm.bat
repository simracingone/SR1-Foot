@echo off
setlocal
for %%I in ("%~dp0.") do set "APP_ROOT=%%~fI"
cd /d "%APP_ROOT%"
if not exist "%APP_ROOT%\node_modules\electron\dist\electron.exe" (
  echo Lancez installer.bat une premiere fois pour installer SR1 Foot.
  pause
  exit /b 1
)
"%APP_ROOT%\node_modules\electron\dist\electron.exe" . --fdm
if errorlevel 1 (
  echo Le module Faits de match n'a pas pu demarrer.
  pause
  exit /b 1
)
