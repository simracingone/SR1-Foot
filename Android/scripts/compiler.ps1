param([switch]$Installer, [switch]$Tests)
$ErrorActionPreference = 'Stop'
$androidProject = Split-Path $PSScriptRoot -Parent
$toolRoot = Join-Path $androidProject '.tools'
if ($Installer) { & (Join-Path $PSScriptRoot 'installer-outils.ps1') }
$portableJava = Get-ChildItem (Join-Path $toolRoot 'jdk') -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName 'bin\java.exe') } | Select-Object -First 1
if ($portableJava) { $env:JAVA_HOME = $portableJava.FullName }
if (-not $env:JAVA_HOME) { throw 'Java absent. Lance installer-outils.ps1 ou installe Android Studio.' }
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
if (Test-Path (Join-Path $toolRoot 'sdk\platforms\android-35\android.jar')) { $env:ANDROID_HOME = Join-Path $toolRoot 'sdk' }
elseif (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (-not (Test-Path (Join-Path $env:ANDROID_HOME 'platforms\android-35\android.jar'))) { throw 'SDK Android 35 absent. Lance installer-outils.ps1.' }
$gradle = Join-Path $toolRoot 'gradle-8.9\bin\gradle.bat'
if (-not (Test-Path $gradle)) { throw 'Gradle portable absent. Lance installer-outils.ps1, ou ouvre le projet dans Android Studio.' }
$env:GRADLE_USER_HOME = Join-Path $toolRoot 'gradle-cache'
& (Join-Path $PSScriptRoot 'verifier-regles.ps1')
Push-Location $androidProject
try {
    $tasks = @('assembleDebug', 'lintDebug')
    if ($Tests) { $tasks += 'connectedDebugAndroidTest' }
    & $gradle --no-daemon @tasks
    if ($LASTEXITCODE -ne 0) { throw 'La compilation ou les controles Android ont echoue.' }
    Write-Host "APK : $androidProject\app\build\outputs\apk\debug\app-debug.apk"
} finally { Pop-Location }
