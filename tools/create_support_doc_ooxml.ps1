$ErrorActionPreference = 'Stop'
$out = 'C:\Users\evdog\Documents\SR1FOOT\docs\journal-resolution-sr1foot.docx'
$tmp = Join-Path $env:TEMP ('sr1foot-doc-' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path (Join-Path $tmp '_rels'), (Join-Path $tmp 'word'), (Join-Path $tmp 'word\_rels') -Force | Out-Null
function Esc([string]$s){ return [System.Security.SecurityElement]::Escape($s) }
function P([string]$text,[string]$style='Normal') { return "<w:p><w:pPr><w:pStyle w:val='$style'/></w:pPr><w:r><w:t xml:space='preserve'>$(Esc $text)</w:t></w:r></w:p>" }
function Bullet([string]$text) { return "<w:p><w:pPr><w:pStyle w:val='ListBullet'/></w:pPr><w:r><w:t xml:space='preserve'>$(Esc $text)</w:t></w:r></w:p>" }
function Num([string]$text) { return "<w:p><w:pPr><w:pStyle w:val='ListNumber'/></w:pPr><w:r><w:t xml:space='preserve'>$(Esc $text)</w:t></w:r></w:p>" }
function H1([string]$text){ return P $text 'Heading1' }
function H2([string]$text){ return P $text 'Heading2' }
function Cell([string]$text,[bool]$header=$false){$fill=if($header){'213A5B'}else{'F5F7FA'};$color=if($header){'FFFFFF'}else{'222222'};return "<w:tc><w:tcPr><w:shd w:fill='$fill'/></w:tcPr><w:p><w:r><w:rPr><w:color w:val='$color'/><w:$((if($header){'b'}else{'rStyle'}))/></w:rPr><w:t>$(Esc $text)</w:t></w:r></w:p></w:tc>"}
function Row([string[]]$cells,[bool]$header=$false){$x='<w:tr>';foreach($c in $cells){$x+=Cell $c $header};return $x+'</w:tr>'}
$body=''
$body += P 'SR1FOOT : journal des problèmes et solutions' 'Title'
$body += P 'Retour d’expérience pour une vidéo YouTube · 12 décembre 2026' 'Subtitle'
$body += H1 'Résumé en une minute'
$body += P "La journee a commence par une correction de formation sur tablette, puis par un diagnostic de connexion Android. L APK a ete corrige et compile. Le transfert a ete bloque par la liaison ADB et l autorisation Android, pas par le code. Apres activation du debogage USB et acceptation de l autorisation RSA, la tablette a ete detectee et la nouvelle version installee avec succes."
$body += H1 '1. Problèmes fonctionnels et visuels dans la formation tablette'
@( "Sélecteur tactique incohérent : les joueurs étaient regroupés par grandes catégories, ce qui plaçait mal les milieux offensifs et défensifs.", "Terrain trop recadré : les vignettes horizontales ne montraient pas correctement toute la surface.", "Interface différente de la maquette : il fallait des mini-terrains verts, le nom au-dessus et des points blancs.", "En-tête trop chargé : rencontre, schéma tactique et encadrement prenaient trop de place et répétaient l’accueil." ) | % { $body += Bullet $_ }
$body += H1 '2. Corrections réalisées dans l’application'
@('Géométrie des formations : les quatorze systèmes utilisent désormais leurs vraies lignes tactiques.','Aperçu vertical : les cartes montrent tout le terrain sans recadrage excessif.','Sélecteur visuel : grille de mini-terrains, nom de la formation au-dessus et points blancs cliquables.','En-tête tablette : club, équipe et saison regroupés en haut, avec moins de doublons.','Identité de l’application : logo SR1 FOOT en bouclier bordeaux intégré à l’en-tête et au lancement Android.') | % { $body += Bullet $_ }
$body += H1 '3. Problèmes de connexion rencontrés'
$body += '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/></w:tblPr>'
$body += Row @('Symptôme','Cause ou constat','Résolution') $true
@(
 @('Port ADB qui change','Le port sans fil change après redémarrage ou réactivation.','Relire Adresse IP et port.'),
 @('Code et port confondus','Le port de jumelage et le port principal sont différents.','Utiliser chaque port au bon moment.'),
 @('Erreur 10013','La session ne pouvait pas atteindre le réseau local.','Tester la passerelle et la tablette pour isoler le réseau.'),
 @('ADB sans appareil','La tablette était non autorisée ou le débogage USB désactivé.','Activer le débogage et accepter la fenêtre RSA.'),
 @('Pare-feu Windows','Les règles ADB nécessitaient des droits administrateur.','Autoriser adb.exe sur le réseau privé.'),
 @('Mode de connexion','MTP pouvait fonctionner sans que ADB soit autorisé.','Distinguer transfert de fichiers et débogage USB.')
) | % { $body += Row $_ }
$body += '</w:tbl>'
$body += H1 '4. Méthode de diagnostic retenue'
@( "Vérifier adb devices.", "Distinguer port de jumelage et port principal.", "Tester la connectivité vers la passerelle puis la tablette.", "Contrôler le pare-feu et les droits administrateur.", "Basculer en USB lorsque le Wi‑Fi ADB reste inaccessible.", "Déverrouiller la tablette et accepter l’autorisation RSA.", "Installer l’APK avec adb install -r et relancer l’application." ) | % { $body += Num $_ }
$body += H1 '5. Résultat final'
$body += P "La cause finale du blocage etait l absence d autorisation ADB USB : la tablette apparaissait unauthorized. Apres acceptation de l autorisation RSA, elle a ete detectee comme device. L APK a ensuite ete installe avec succes et SR1FOOT a ete relancee."
$body += P "La version installee contient la correction des positions tactiques, les terrains verticaux, le selecteur visuel par mini-terrains et les ajustements d en-tete de la tablette."
$body += H1 '6. Points à expliquer dans la vidéo'
@( "Un port ADB n’est pas permanent : il faut le relire après un redémarrage.", "Le code à six chiffres sert au jumelage et ne remplace pas le port principal.", "unauthorized signifie que la tablette attend l’autorisation RSA.", "Le transfert de fichiers et le débogage USB sont deux réglages différents.", "Un test réseau sépare un problème de code d’un problème de pare-feu ou d’isolement Wi‑Fi." ) | % { $body += Bullet ('À retenir : ' + $_) }
$body += H1 'Annexe : commandes utiles'
@('adb devices','adb pair IP:PORT_JUMELAGE CODE','adb connect IP:PORT_PRINCIPAL','adb install -r app-debug.apk') | % { $body += P $_ 'Code' }
$document = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?><w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'><w:body>$body<w:sectPr><w:pgSz w:w='11906' w:h='16838'/><w:pgMar w:top='900' w:right='900' w:bottom='900' w:left='900'/></w:sectPr></w:body></w:document>"
$styles = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?><w:styles xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'><w:style w:type='paragraph' w:default='1' w:styleId='Normal'><w:name w:val='Normal'/><w:rPr><w:rFonts w:ascii='Aptos' w:hAnsi='Aptos'/><w:sz w:val='21'/></w:rPr></w:style><w:style w:type='paragraph' w:styleId='Title'><w:name w:val='Title'/><w:rPr><w:rFonts w:ascii='Aptos Display' w:hAnsi='Aptos Display'/><w:b/><w:sz w:val='40'/><w:color w:val='213A5B'/></w:rPr></w:style><w:style w:type='paragraph' w:styleId='Subtitle'><w:name w:val='Subtitle'/><w:rPr><w:i/><w:color w:val='5F7089'/></w:rPr></w:style><w:style w:type='paragraph' w:styleId='Heading1'><w:name w:val='Heading 1'/><w:rPr><w:b/><w:sz w:val='30'/><w:color w:val='213A5B'/></w:rPr></w:style><w:style w:type='paragraph' w:styleId='Heading2'><w:name w:val='Heading 2'/><w:rPr><w:b/><w:sz w:val='24'/><w:color w:val='8E2444'/></w:rPr></w:style><w:style w:type='paragraph' w:styleId='ListBullet'><w:name w:val='List Bullet'/><w:pPr><w:numPr><w:ilvl w:val='0'/><w:numId w:val='1'/></w:numPr></w:pPr></w:style><w:style w:type='paragraph' w:styleId='ListNumber'><w:name w:val='List Number'/><w:pPr><w:numPr><w:ilvl w:val='0'/><w:numId w:val='2'/></w:numPr></w:pPr></w:style><w:style w:type='paragraph' w:styleId='Code'><w:name w:val='Code'/><w:rPr><w:rFonts w:ascii='Consolas' w:hAnsi='Consolas'/><w:color w:val='8E2444'/></w:rPr></w:style></w:styles>"
$ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'
$rels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
$wrels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'
Set-Content (Join-Path $tmp "[Content_Types].xml") $ct -Encoding UTF8
Set-Content (Join-Path $tmp "_rels\.rels") $rels -Encoding UTF8
Set-Content (Join-Path $tmp "word\document.xml") $document -Encoding UTF8
Set-Content (Join-Path $tmp "word\styles.xml") $styles -Encoding UTF8
Set-Content (Join-Path $tmp "word\_rels\document.xml.rels") $wrels -Encoding UTF8
if(Test-Path $out){Remove-Item $out -Force}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($tmp,$out)
Remove-Item $tmp -Recurse -Force
Write-Output $out
