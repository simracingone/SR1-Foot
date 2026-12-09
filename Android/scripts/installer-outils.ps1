param([switch]$AccepterLicencesSdk, [switch]$AvecEmulateur)
$ErrorActionPreference = 'Stop'
$OutputEncoding = New-Object System.Text.ASCIIEncoding
$androidProject = Split-Path $PSScriptRoot -Parent
$toolRoot = Join-Path $androidProject '.tools'
$downloadRoot = Join-Path $toolRoot 'downloads'
New-Item -ItemType Directory -Force -Path $downloadRoot | Out-Null
$ProgressPreference = 'SilentlyContinue'

function Download-File([string]$Url, [string]$Target, [string]$Sha256 = '') {
    if (-not (Test-Path -LiteralPath $Target)) { Invoke-WebRequest -Uri $Url -OutFile $Target }
    if ($Sha256 -and (Get-FileHash -LiteralPath $Target -Algorithm SHA256).Hash -ne $Sha256) {
        throw "Somme de controle incorrecte : $Target. Conserver ce fichier pour diagnostic et le retirer manuellement avant de relancer."
    }
}

if (-not (Test-Path (Join-Path $toolRoot 'jdk'))) {
    $releases = Invoke-RestMethod 'https://api.adoptium.net/v3/assets/latest/17/hotspot?architecture=x64&image_type=jdk&os=windows&vendor=eclipse'
    $jdkPackage = $releases[0].binary.package
    $jdkZip = Join-Path $downloadRoot 'jdk17.zip'
    Download-File $jdkPackage.link $jdkZip $jdkPackage.checksum
    Expand-Archive -LiteralPath $jdkZip -DestinationPath (Join-Path $toolRoot 'jdk')
}
$javaDirectory = Get-ChildItem (Join-Path $toolRoot 'jdk') -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'bin\java.exe') } | Select-Object -First 1
if (-not $javaDirectory) { throw 'Java 17 portable absent ou incomplet.' }
$env:JAVA_HOME = $javaDirectory.FullName
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
$env:ANDROID_HOME = Join-Path $toolRoot 'sdk'

$gradleHome = Join-Path $toolRoot 'gradle-8.9'
if (-not (Test-Path (Join-Path $gradleHome 'bin\gradle.bat'))) {
    $checksum = (Invoke-RestMethod 'https://services.gradle.org/distributions/gradle-8.9-bin.zip.sha256').Trim()
    $gradleZip = Join-Path $downloadRoot 'gradle-8.9-bin.zip'
    Download-File 'https://services.gradle.org/distributions/gradle-8.9-bin.zip' $gradleZip $checksum
    Expand-Archive -LiteralPath $gradleZip -DestinationPath $toolRoot -Force
}
$sdkManager = Join-Path $env:ANDROID_HOME 'cmdline-tools\19.0\bin\sdkmanager.bat'
if (-not (Test-Path $sdkManager)) {
    $sdkZip = Join-Path $downloadRoot 'commandlinetools-19.zip'
    Download-File 'https://dl.google.com/android/repository/commandlinetools-win-13114758_latest.zip' $sdkZip
    $expandedTools = Join-Path $toolRoot 'commandline-package-19'
    Expand-Archive -LiteralPath $sdkZip -DestinationPath $expandedTools -Force
    New-Item -ItemType Directory -Force (Join-Path $env:ANDROID_HOME 'cmdline-tools\19.0') | Out-Null
    Copy-Item -Path (Join-Path $expandedTools 'cmdline-tools\*') -Destination (Join-Path $env:ANDROID_HOME 'cmdline-tools\19.0') -Recurse -Force
}
if ($AccepterLicencesSdk) {
    1..100 | ForEach-Object { 'y' } | & $sdkManager "--sdk_root=$env:ANDROID_HOME" --licenses
} else {
    Write-Host 'Lis les licences gratuites du SDK Android avant de les accepter.'
    & $sdkManager "--sdk_root=$env:ANDROID_HOME" --licenses
}
if ($LASTEXITCODE -ne 0) { throw 'Acceptation des licences Android non terminee.' }
$packages = @('platform-tools', 'platforms;android-35', 'build-tools;34.0.0')
if ($AvecEmulateur) { $packages += @('emulator', 'system-images;android-35;google_apis;x86_64') }
foreach ($package in $packages) {
    & $sdkManager "--sdk_root=$env:ANDROID_HOME" "`"$package`""
    if ($LASTEXITCODE -ne 0) { throw "Installation SDK incomplete : $package" }
}
if ($LASTEXITCODE -ne 0) { throw 'Installation SDK incomplete.' }
Write-Host 'Outils installes uniquement dans Android\.tools. Aucune configuration globale modifiee.'
