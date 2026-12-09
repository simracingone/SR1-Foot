param([switch]$TransfererDonneesPc)
$ErrorActionPreference = 'Stop'
$androidProject = Split-Path $PSScriptRoot -Parent
$adb = Join-Path $androidProject '.tools\sdk\platform-tools\adb.exe'
$apk = Join-Path $androidProject 'app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path -LiteralPath $adb)) { throw 'Les outils USB Android ne sont pas installes.' }
if (-not (Test-Path -LiteralPath $apk)) { throw 'APK absent. Lance compiler.bat avant le test.' }
$devices = & $adb devices
if ($LASTEXITCODE -ne 0) { throw 'Detection USB impossible.' }
$phones = @($devices | Where-Object { $_ -match '^([^\s:]+)\s+(device|unauthorized|offline)\s*$' -and $_ -notmatch '^emulator-' })
if ($phones.Count -ne 1) { throw 'Branche un seul telephone USB, deverrouille-le et active le debogage USB.' }
$phone = $phones[0] -split '\s+'
if ($phone[1] -eq 'unauthorized') { throw 'Accepte Autoriser le debogage USB sur le telephone, puis relance ce raccourci.' }
if ($phone[1] -ne 'device') { throw 'Telephone hors ligne. Debranche puis rebranche le cable USB.' }
$serial = $phone[0]
if ($TransfererDonneesPc) {
    & (Join-Path $PSScriptRoot 'transferer-donnees-pc.ps1') -Serial $serial
    return
}
& $adb -s $serial install -r $apk
if ($LASTEXITCODE -ne 0) { throw 'Installation refusee ou interrompue. Verifie les messages sur le telephone.' }
& $adb -s $serial shell am start -n 'fr.sr1foot.android/.MainActivity'
if ($LASTEXITCODE -ne 0) { throw 'Ouverture de SR1 Foot impossible.' }
Write-Host 'SR1 Foot est ouvert sur le telephone. Les donnees Android ont ete conservees. Aucun emulateur lance.'
