param([string]$DeviceName = 'SR1_Foot_Test')
$ErrorActionPreference = 'Stop'
$OutputEncoding = New-Object System.Text.ASCIIEncoding
$androidProject = Split-Path $PSScriptRoot -Parent
$toolRoot = Join-Path $androidProject '.tools'
$portableJava = Get-ChildItem (Join-Path $toolRoot 'jdk') -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName 'bin\java.exe') } | Select-Object -First 1
if ($portableJava) { $env:JAVA_HOME=$portableJava.FullName; $env:Path="$env:JAVA_HOME\bin;$env:Path" }
$sdk = Join-Path $toolRoot 'sdk'
if (-not (Test-Path (Join-Path $sdk 'emulator\emulator.exe'))) { throw 'Emulateur absent. Lance scripts\installer-outils.ps1 -AvecEmulateur.' }
$env:ANDROID_HOME = $sdk
$env:ANDROID_AVD_HOME = Join-Path $toolRoot 'avd'
New-Item -ItemType Directory -Force $env:ANDROID_AVD_HOME | Out-Null
$emulator = Join-Path $sdk 'emulator\emulator.exe'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$apk = Join-Path $androidProject 'app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path $apk)) { throw 'Compile d abord l APK avec scripts\compiler.ps1.' }
$running = & $adb devices
if (-not ($running -match 'emulator-\d+\s+device')) {
    & $emulator -accel-check
    if ($LASTEXITCODE -ne 0) { throw 'Virtualisation indisponible : active la virtualisation et la plateforme hyperviseur Windows avant de lancer le test.' }
    $avdManager = Join-Path $sdk 'cmdline-tools\19.0\bin\avdmanager.bat'
    $existing = & $emulator -list-avds
    if ($existing -notcontains $DeviceName) {
        & $avdManager create avd --name $DeviceName --device pixel_6 --package '"system-images;android-35;google_apis;x86_64"'
        if ($LASTEXITCODE -ne 0) { throw 'Creation de l appareil virtuel impossible.' }
    }
    Start-Process -FilePath $emulator -ArgumentList @('-avd',$DeviceName,'-no-snapshot-load') -WindowStyle Hidden
}
& $adb -e wait-for-device
$ready = $false
for ($attempt=0; $attempt -lt 120; $attempt++) {
    if (([string](& $adb -e shell getprop sys.boot_completed)).Trim() -eq '1') { $ready=$true; break }
    Start-Sleep -Seconds 2
}
if (-not $ready) { throw 'Le demarrage Android prend trop de temps. Relance le test une fois l emulateur pret.' }
& $adb -e install -r $apk
if ($LASTEXITCODE -ne 0) { throw 'Installation de l APK impossible.' }
& $adb -e shell am start -n 'fr.sr1foot.android/.MainActivity'
if ($LASTEXITCODE -ne 0) { throw 'Lancement impossible.' }
