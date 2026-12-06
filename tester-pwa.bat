@echo off
setlocal
for %%I in ("%~dp0.") do set "APP_ROOT=%%~fI"
set "PWA_ROOT=%APP_ROOT%\PWA"

if not exist "%PWA_ROOT%\index.html" (
  echo Le dossier PWA est introuvable.
  pause
  exit /b 1
)

echo Demarrage du test SR1 Foot Mobile...
start "SR1 Foot PWA serveur" /b python -m http.server 4173 --bind 0.0.0.0 --directory "%APP_ROOT%"
timeout /t 1 /nobreak >nul
set "BRAVE=%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe"
if exist "%BRAVE%" (start "" "%BRAVE%" "http://127.0.0.1:4173/PWA/") else (start "" "http://127.0.0.1:4173/PWA/")
echo La PWA est ouverte dans Brave.
echo Laisse cette fenetre ouverte pendant le test.
echo Ferme-la pour arreter le serveur.
pause
