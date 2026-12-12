from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.section import WD_SECTION

OUT = r'C:\Users\evdog\Documents\SR1FOOT\docs\journal-resolution-sr1foot.docx'

def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = tcPr.find(qn('w:shd'))
    if shd is None:
        shd = OxmlElement('w:shd'); tcPr.append(shd)
    shd.set(qn('w:fill'), fill)

def set_cell_text(cell, text, bold=False, color='000000', size=9):
    cell.text = ''
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(text)
    r.bold = bold; r.font.size = Pt(size); r.font.color.rgb = RGBColor.from_string(color)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER

def add_bullet(doc, label, text):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run(label + ' : '); r.bold = True
    p.add_run(text)

doc = Document()
sec = doc.sections[0]
sec.top_margin = Inches(.7); sec.bottom_margin = Inches(.7)
sec.left_margin = Inches(.75); sec.right_margin = Inches(.75)

styles = doc.styles
styles['Normal'].font.name = 'Aptos'; styles['Normal'].font.size = Pt(10.5)
styles['Normal']._element.rPr.rFonts.set(qn('w:eastAsia'), 'Aptos')
for name, size, color in [('Title', 20, '213A5B'), ('Heading 1', 15, '213A5B'), ('Heading 2', 12, '8E2444')]:
    st = styles[name]; st.font.name = 'Aptos Display'; st.font.size = Pt(size); st.font.bold = True; st.font.color.rgb = RGBColor.from_string(color)
    st._element.rPr.rFonts.set(qn('w:eastAsia'), 'Aptos Display')

p = doc.add_paragraph(style='Title'); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.add_run('SR1FOOT : journal des problèmes et solutions')
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('Retour d’expérience pour une vidéo YouTube · 12 décembre 2026'); r.italic = True; r.font.color.rgb = RGBColor(95, 112, 137)

doc.add_heading('Résumé en une minute', level=1)
doc.add_paragraph("La journée a commencé par une correction d’interface de formation sur tablette, puis s’est transformée en diagnostic de connexion Android. Le point clé est que l’APK a bien été corrigé et compilé ; le transfert a été bloqué plusieurs heures par la liaison ADB et l’autorisation Android, pas par le code de l’application. Après activation du débogage USB et acceptation de l’autorisation RSA, la tablette a finalement été détectée et la nouvelle version a été installée avec succès.")

doc.add_heading('1. Problèmes fonctionnels et visuels dans la formation tablette', level=1)
add_bullet(doc, 'Sélecteur tactique incohérent', "les premiers aperçus regroupaient les joueurs par grandes catégories. Les milieux offensifs, milieux défensifs et lignes intermédiaires n’étaient donc pas placés sur leurs vraies lignes.")
add_bullet(doc, 'Terrain trop recadré', "les vignettes étaient trop horizontales et ne montraient pas correctement toute la surface du terrain.")
add_bullet(doc, 'Interface différente de la maquette', "l’utilisateur voulait des mini-terrains verts, le nom de la formation au-dessus et des points blancs représentant les joueurs, plutôt que des cercles de rôles ou des maillots.")
add_bullet(doc, 'En-tête tablette trop chargé', "la rencontre, le schéma tactique et l’encadrement prenaient trop de place et répétaient des choix déjà présents sur l’accueil.")

doc.add_heading('2. Corrections réalisées dans l’application', level=1)
add_bullet(doc, 'Géométrie des formations', "les quatorze systèmes tactiques utilisent désormais leurs lignes réelles : attaquants, milieux offensifs, milieux, défenseurs et gardien sont répartis selon la structure de chaque formation.")
add_bullet(doc, 'Aperçu vertical', "les cartes tactiques utilisent un format portrait afin de conserver la visibilité de tout le terrain sans recadrage excessif.")
add_bullet(doc, 'Sélecteur visuel', "les formations sont affichées dans une grille de mini-terrains avec le nom au-dessus et des points blancs cliquables.")
add_bullet(doc, 'En-tête tablette', "le club, l’équipe et la saison sont regroupés dans la partie supérieure ; la sélection de rencontre est plus compacte et les doublons de l’accueil ont été retirés.")
add_bullet(doc, 'Identité de l’application', "le logo SR1 FOOT en forme de bouclier bordeaux a été intégré à l’en-tête et aux ressources de lancement Android.")

doc.add_heading('3. Problèmes de connexion rencontrés', level=1)
table = doc.add_table(rows=1, cols=3); table.alignment = WD_TABLE_ALIGNMENT.CENTER; table.style = 'Table Grid'
widths = [Inches(1.45), Inches(3.2), Inches(2.2)]
headers = ['Symptôme', 'Cause ou constat', 'Résolution']
for i, h in enumerate(headers):
    cell = table.rows[0].cells[i]; cell.width = widths[i]; shade(cell, '213A5B'); set_cell_text(cell, h, True, 'FFFFFF', 9)
rows = [
    ('Port ADB qui change', 'Le port de débogage sans fil change après redémarrage ou réactivation.', 'Relever à chaque fois la ligne Adresse IP et port.'),
    ('Code de jumelage confondu avec le port principal', 'Android affiche un port de jumelage et un autre port de connexion ADB.', 'Utiliser le code uniquement avec le port de jumelage, puis adb connect avec le port principal.'),
    ('Erreur 10013', 'La session d’exécution ne pouvait pas atteindre le réseau local ; même la passerelle était inaccessible.', 'Diagnostic par élimination : ce n’était pas l’APK ni le code Android.'),
    ('ADB sans appareil', 'La tablette était parfois non autorisée ou le débogage USB désactivé.', 'Activer le débogage USB et accepter la fenêtre RSA sur la tablette.'),
    ('Pare-feu Windows', 'Les règles ADB nécessitaient une élévation administrateur.', 'Autoriser adb.exe sur le réseau privé, en entrée et en sortie.'),
    ('Mode de connexion', 'Le transfert MTP pouvait fonctionner sans que ADB soit autorisé.', 'Distinguer transfert de fichiers, débogage USB et débogage sans fil.'),
]
for row in rows:
    cells = table.add_row().cells
    for i, val in enumerate(row):
        cells[i].width = widths[i]; set_cell_text(cells[i], val, False, '222222', 8.5)

doc.add_heading('4. Méthode de diagnostic retenue', level=1)
steps = [
    'Vérifier l’état réel de la tablette avec adb devices.',
    'Distinguer le port de jumelage du port principal de connexion.',
    'Tester la connectivité réseau du PC vers la tablette et vers la passerelle.',
    'Contrôler le pare-feu et les droits administrateur.',
    'Basculer en USB lorsque le Wi‑Fi ADB reste inaccessible.',
    'Déverrouiller la tablette et accepter l’autorisation RSA.',
    'Installer l’APK avec adb install -r, puis relancer l’application.',
]
for s in steps: doc.add_paragraph(s, style='List Number')

doc.add_heading('5. Résultat final', level=1)
doc.add_paragraph("La cause finale du blocage d’installation était l’absence d’autorisation ADB USB : la tablette apparaissait comme unauthorized. Après acceptation de l’autorisation RSA, elle a été détectée comme device. L’APK a ensuite été installé avec succès et l’application SR1FOOT a été relancée.")
doc.add_paragraph("La version installée contient la correction des positions tactiques, les terrains verticaux, le sélecteur visuel par mini-terrains et les ajustements d’en-tête de la tablette.")

doc.add_heading('6. Points à expliquer dans la vidéo', level=1)
for s in [
    'Un port ADB n’est pas permanent : il faut le relire après un redémarrage ou une nouvelle activation.',
    'Le code à six chiffres sert au jumelage ; il ne remplace pas le port principal affiché sur l’écran Débogage sans fil.',
    'Le message unauthorized signifie que la tablette attend l’autorisation RSA, pas que l’APK est défectueux.',
    'Le mode Transfert de fichiers et le Débogage USB sont deux réglages différents.',
    'Un test réseau permet de séparer un problème de code d’un problème de pare-feu ou d’isolement Wi‑Fi.',
]: add_bullet(doc, 'À retenir', s)

doc.add_heading('Annexe : commandes utiles', level=1)
for cmd in [
    'adb devices',
    'adb pair IP:PORT_JUMELAGE CODE',
    'adb connect IP:PORT_PRINCIPAL',
    'adb install -r app-debug.apk',
]:
    p = doc.add_paragraph(); p.paragraph_format.left_indent = Inches(.3); r = p.add_run(cmd); r.font.name = 'Consolas'; r.font.size = Pt(9); r.font.color.rgb = RGBColor.from_string('8E2444')

footer = sec.footer.paragraphs[0]; footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = footer.add_run('SR1FOOT · journal de résolution'); fr.font.size = Pt(8); fr.font.color.rgb = RGBColor(120,120,120)

doc.save(OUT)
print(OUT)
