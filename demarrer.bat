@echo off
setlocal
for %%I in ("%~dp0.") do set "APP_ROOT=%%~fI"
cd /d "%APP_ROOT%"
if not exist "%APP_ROOT%\node_modules\electron\dist\electron.exe" (
  echo Electron n'est pas encore installe dans ce dossier.
  echo Lancez installer.bat une premiere fois avec une connexion Internet.
  pause
  exit /b 1
)
"%APP_ROOT%\node_modules\electron\dist\electron.exe" .
if errorlevel 1 (
  echo SR1 Foot n'a pas pu demarrer. Verifiez que tous les fichiers du logiciel sont presents.
  pause
  exit /b 1
)
