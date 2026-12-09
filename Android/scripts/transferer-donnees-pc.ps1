param([string]$Serial = '')
$ErrorActionPreference = 'Stop'
$androidProject = Split-Path $PSScriptRoot -Parent
$adb = Join-Path $androidProject '.tools\sdk\platform-tools\adb.exe'
$apk = Join-Path $androidProject 'app\build\outputs\apk\debug\app-debug.apk'
$testApk = Join-Path $androidProject 'app\build\outputs\apk\androidTest\debug\app-debug-androidTest.apk'
if (-not (Test-Path $apk) -or -not (Test-Path $testApk)) { throw 'Compiler d abord le projet et assembleDebugAndroidTest.' }
$devices = & $adb devices
if (-not $Serial) {
    $serials = @($devices | Where-Object { $_ -match '^emulator-\d+\s+device$' } | ForEach-Object { ($_ -split '\s+')[0] })
    if ($serials.Count -ne 1) { throw 'Un seul emulateur doit etre demarre, ou indiquer -Serial explicitement.' }
    $Serial = $serials[0]
}
node (Join-Path $PSScriptRoot 'preparer-donnees-pc.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Preparation des donnees impossible.' }
$manifestFile = Join-Path $androidProject 'private\pc-import-manifest.json'
$manifest = Get-Content -Raw -LiteralPath $manifestFile | ConvertFrom-Json
& $adb -s $Serial install -r $apk
if ($LASTEXITCODE -ne 0) { throw 'Installation de l application impossible.' }
& $adb -s $Serial install -r $testApk
if ($LASTEXITCODE -ne 0) { throw 'Installation de l outil de transfert impossible.' }
$remote = '/sdcard/Android/data/fr.sr1foot.android/files'
& $adb -s $Serial shell mkdir -p $remote
if ($LASTEXITCODE -ne 0) { throw 'Preparation du stockage Android impossible.' }
& $adb -s $Serial push (Join-Path $androidProject 'private\pc-import.json') "$remote/pc-import.json"
if ($LASTEXITCODE -ne 0) { throw 'Copie du paquet impossible.' }
$report = & $adb -s $Serial shell am instrument -w -e importPc true -e expectedSha256 $manifest.sha256 'fr.sr1foot.android.test/fr.sr1foot.android.NativeTestRunner'
$report | Write-Output
if (-not ($report -match 'IMPORT_PC_OK')) { throw 'Le transfert n a pas ete valide. Consulter le rapport Android.' }
& $adb -s $Serial pull "$remote/pc-import-report.json" (Join-Path $androidProject 'private\pc-import-report.json')
if ($LASTEXITCODE -ne 0) { throw 'Recuperation du rapport impossible.' }
$result = Get-Content -Raw (Join-Path $androidProject 'private\pc-import-report.json') | ConvertFrom-Json
if (-not $result.allSourceRecordsPreserved -or $result.sha256 -ne $manifest.sha256) { throw 'La verification des donnees a echoue.' }
& $adb -s $Serial shell am start -n 'fr.sr1foot.android/.MainActivity'
if ($LASTEXITCODE -ne 0) { throw 'Relancement Android impossible.' }
Write-Host 'Donnees PC copiees et verifiees dans Android. Les fichiers PC sont inchanges.'
