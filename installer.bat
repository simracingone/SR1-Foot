@echo off
setlocal EnableExtensions
title SR1 Foot - Installation
cd /d "%~dp0"
for %%I in ("%~dp0.") do set "ROOT=%%~fI"
set "RUNTIME=%ROOT%\runtime"
set "NODE_VERSION=22.14.0"
set "NODE_ZIP=%TEMP%\sr1-foot-node-%NODE_VERSION%.zip"
set "INSTALL_LOG=%ROOT%\installation.log"
set "NODE="
set "NPM="
set "PORTABLE=1"

echo.
echo  ==========================================
echo          SR1 FOOT - INSTALLATION
echo  ==========================================
echo.
if not exist "%ROOT%\package.json" (
  echo [ERREUR] package.json introuvable dans le dossier du projet.
  pause
  exit /b 1
)

set "SYSTEM_NODE="
set "SYSTEM_NPM_CMD="
set "SYSTEM_NPM_DIR="
for /f "delims=" %%N in ('where node.exe 2^>nul') do if not defined SYSTEM_NODE set "SYSTEM_NODE=%%N"
for /f "delims=" %%N in ('where npm.cmd 2^>nul') do if not defined SYSTEM_NPM_CMD set "SYSTEM_NPM_CMD=%%N"
if not defined SYSTEM_NODE goto portable_node
if not defined SYSTEM_NPM_CMD goto portable_node
for %%I in ("%SYSTEM_NPM_CMD%") do set "SYSTEM_NPM_DIR=%%~dpI"
if not exist "%SYSTEM_NPM_DIR%node_modules\npm\bin\npm-cli.js" goto portable_node
echo Node.js et npm trouves sur ce PC. Installation locale au projet.
set "NODE=%SYSTEM_NODE%"
set "NPM=%SYSTEM_NPM_DIR%node_modules\npm\bin\npm-cli.js"
goto install_deps

:portable_node
if not exist "%RUNTIME%\node.exe" goto download_node
if not exist "%RUNTIME%\node_modules\npm\bin\npm-cli.js" goto download_node
echo Utilisation du Node.js portable du projet.
set "NODE=%RUNTIME%\node.exe"
set "NPM=%RUNTIME%\node_modules\npm\bin\npm-cli.js"
set "PORTABLE=1"
set "PATH=%RUNTIME%;%PATH%"
goto install_deps

:download_node
if not exist "%RUNTIME%" mkdir "%RUNTIME%"
echo Node.js n'est pas installe sur ce PC. Telechargement du runtime local...
curl.exe -L --fail --silent --show-error "https://nodejs.org/dist/v%NODE_VERSION%/node-v%NODE_VERSION%-win-x64.zip" -o "%NODE_ZIP%"
if errorlevel 1 goto download_error
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Expand-Archive -LiteralPath '%NODE_ZIP%' -DestinationPath '%RUNTIME%\unpack' -Force; $src=Join-Path '%RUNTIME%\unpack' 'node-v%NODE_VERSION%-win-x64'; Copy-Item -LiteralPath (Join-Path $src 'node.exe') -Destination '%RUNTIME%\node.exe' -Force; New-Item -ItemType Directory -Path '%RUNTIME%\node_modules' -Force | Out-Null; Copy-Item -LiteralPath (Join-Path $src 'node_modules\npm') -Destination '%RUNTIME%\node_modules\npm' -Recurse -Force; Remove-Item -LiteralPath '%RUNTIME%\unpack' -Recurse -Force; Remove-Item -LiteralPath '%NODE_ZIP%' -Force"
if errorlevel 1 goto extract_error
set "NODE=%RUNTIME%\node.exe"
set "NPM=%RUNTIME%\node_modules\npm\bin\npm-cli.js"
set "PORTABLE=1"
set "PATH=%RUNTIME%;%PATH%"

:install_deps
echo Node version:
"%NODE%" --version
if errorlevel 1 goto node_error
echo Installation de Bootstrap et Electron dans le dossier du projet...
echo Installation lancee le %DATE% a %TIME% > "%INSTALL_LOG%"
echo Node: %NODE% >> "%INSTALL_LOG%"
"%NODE%" "%NPM%" install --prefix "%ROOT%" --no-audit --no-fund --fetch-retries=3 --fetch-timeout=120000 --loglevel verbose >> "%INSTALL_LOG%" 2>&1
if errorlevel 1 goto npm_error
if not exist "%ROOT%\node_modules\electron\dist\electron.exe" goto electron_error
echo.
echo Installation terminee. Lancez demarrer.bat.
pause
exit /b 0

:download_error
echo [ERREUR] Telechargement de Node.js impossible. Verifiez Internet puis relancez.
pause
exit /b 1
:extract_error
echo [ERREUR] Extraction du runtime impossible. Verifiez l'espace disque et les droits du dossier.
pause
exit /b 1
:node_error
echo [ERREUR] Node.js ne fonctionne pas correctement.
pause
exit /b 1
:npm_error
echo [ERREUR] npm n'a pas pu installer les dependances. Le detail est affiche ci-dessus.
echo.
echo --- Journal npm ---
type "%INSTALL_LOG%"
echo --- Fin du journal ---
echo Le journal complet est conserve ici : "%INSTALL_LOG%"
pause
exit /b 1
:electron_error
echo [ERREUR] L'installation s'est terminee sans trouver Electron. Relancez installer.bat.
pause
exit /b 1
