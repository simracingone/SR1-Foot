param([switch]$ComparerDonneesPc)
$ErrorActionPreference = 'Stop'
$androidProject = Split-Path $PSScriptRoot -Parent
$javaDirectory = Get-ChildItem (Join-Path $androidProject '.tools\jdk') -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
$javaRoot = if ($env:JAVA_HOME) { $env:JAVA_HOME } elseif ($javaDirectory) { $javaDirectory.FullName } else { throw 'Java 17 requis.' }
$outputDirectory = Join-Path $androidProject '.tools\host-tests'
New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null
$javaSources = Join-Path $androidProject 'app\src\main\java\fr\sr1foot\android'
$sources = @('PcReference.java', 'StatsEngine.java', 'LiveClock.java', 'TacticalLayout.java') | ForEach-Object { Join-Path $javaSources $_ }
$sources += @('FootballRulesTest.java', 'TacticalLayoutTest.java') | ForEach-Object { Join-Path (Join-Path $androidProject 'host-tests') $_ }
$cases = @('FootballRulesTest', 'TacticalLayoutTest')
if ($ComparerDonneesPc) {
    & node (Join-Path $PSScriptRoot 'synchroniser-reference-pc.cjs') --check
    if ($LASTEXITCODE -ne 0) { throw 'Referentiel Android different du PC.' }
    & node (Join-Path $PSScriptRoot 'preparer-parite-statistiques.cjs')
    if ($LASTEXITCODE -ne 0) { throw 'Preparation des cas PC impossible.' }
    $sources += Join-Path $androidProject 'private\pc-parity\PcStatsParityTest.java'
    $cases += 'PcStatsParityTest'
}
& (Join-Path $javaRoot 'bin\javac.exe') -encoding UTF-8 -d $outputDirectory @sources
if ($LASTEXITCODE -ne 0) { throw 'Compilation des controles metier impossible.' }
foreach ($case in $cases) {
    & (Join-Path $javaRoot 'bin\java.exe') -cp $outputDirectory "fr.sr1foot.android.$case"
    if ($LASTEXITCODE -ne 0) { throw "Echec : $case" }
}
