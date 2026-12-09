# SR1 Foot Android — version native 0.4

Projet Android indépendant de la version PC et du dossier PWA. L’interface utilise les composants Android natifs en Java, sans WebView, site web encapsulé, abonnement, serveur ni service cloud.

## Interface tactile

Le style validé est intégré : fond gris bleuté, cartes blanches, titres ardoise, icônes vectorielles natives et actions vertes. L’accueil regroupe les dix accès en deux colonnes ; un bouton fixe permet de revenir à l’accueil depuis chaque module. Les zones d’action ont une hauteur minimale de 48 dp, les boutons principaux de 56 dp et les raccourcis du direct de 72 dp. Le contraste des textes secondaires est renforcé pour la lecture en extérieur.

L’effectif propose une recherche, des filtres Tous / Disponibles / Blessés, une grille compacte et des fiches joueurs avec onglets Profil / Statistiques. Les photos gardent un cadre vertical 3:4 et sont affichées entièrement, sans recadrage horizontal. L’ajout et la modification des joueurs restent accessibles au-dessus de la navigation du bas.

Le calendrier s’ouvre sur À venir ; les clubs distinguent équipes gérées et adversaires. Les compositions et le onze type montrent les portraits sur le terrain natif tactile. Les postes possèdent des icônes colorées. Les formulaires regroupent identité, profil sportif, disponibilité et notes, avec aperçu de photo ou de blason et des sélecteurs de date/heure Android.

Le direct affiche le score, un chronomètre persistant et les phases du match. Il conserve l’écran allumé pendant son utilisation, propose douze raccourcis colorés puis le référentiel complet des 67 actions du PC. Les remplacements distinguent le terrain du banc. La chronologie permet de corriger, supprimer ou annuler une saisie ; une correction historique ne modifie le score que si l’option est cochée. La position de défilement reste stable après une action rapide.

Les contrôles locaux couvrent la compilation, Lint, les 14 schémas tactiques, les règles de statistiques et de chronomètre. Une comparaison directe avec le calcul PC vérifie les 74 cas joueur/équipe des données locales actuelles, sans inclure ces données dans l’APK. La validation visuelle et les tests instrumentés de cette nouvelle version sur le téléphone restent à faire. La compilation est limitée à deux workers et 1 Go de mémoire Java ; aucun émulateur n’est lancé par `compiler.bat`.

## Tester sous Windows

### Tester directement sur un téléphone USB

Avec un téléphone Android déverrouillé, débogage USB activé et ordinateur autorisé, lancer `tester-telephone.bat`. Ce raccourci installe la version de test et l’ouvre sur le téléphone. Il ne lance ni émulateur ni compilation et conserve les données Android déjà enregistrées.

Pour copier également les données PC : `scripts/tester-telephone.ps1 -TransfererDonneesPc`. Cette copie est explicite et ponctuelle ; les futurs lancements du raccourci ne remplacent pas automatiquement les données du téléphone.

Sur les Samsung récents, le Bloqueur automatique peut empêcher l’activation du débogage USB. Le désactiver temporairement pour le déploiement, puis désactiver le débogage USB et réactiver le Bloqueur automatique après les tests. L’application installée fonctionne ensuite sans connexion au PC.

### Tester dans l’émulateur

Les outils gratuits sont conservés dans `Android/.tools`, qui n’est pas versionné. Ils ne changent pas les variables d’environnement globales de Windows.

1. Première installation : lancer `scripts/installer-outils.ps1 -AvecEmulateur`. Le script présente les licences du SDK Google. Les téléchargements peuvent représenter plusieurs Go.
2. Double-cliquer sur `compiler.bat` pour compiler l’APK et effectuer les contrôles Android.
3. Double-cliquer sur `tester-windows.bat` pour démarrer l’appareil virtuel, installer l’APK et ouvrir l’application.

La virtualisation et la plateforme hyperviseur Windows doivent être disponibles. Aucun changement de fonctionnalité Windows n’est effectué automatiquement. Si elles sont absentes, un téléphone Android branché en USB peut également servir de cible de test.

Le projet peut aussi être ouvert directement dans Android Studio, gratuit : choisir le dossier `Android`, laisser Gradle synchroniser, puis exécuter le module `app` sur un appareil virtuel.

Tests automatisés sur un appareil déjà connecté : `scripts/compiler.ps1 -Tests`. Les sept tests instrumentés vérifient les données isolées, les saisons, les sauvegardes, les blessures, les statistiques, les corrections/annulations, l’accueil en deux colonnes, l’ouverture des modules et le ratio vertical des portraits. Ils n’importent pas les données personnelles du PC et ne démarrent pas d’émulateur. Les tests de `host-tests/` fonctionnent directement avec Java, sans appareil Android : `scripts/verifier-regles.ps1`. Ajouter `-ComparerDonneesPc` pour vérifier le référentiel et comparer les statistiques avec les données PC locales (nécessite Node).

L’APK de test est généré dans `app/build/outputs/apk/debug/app-debug.apk`. Il est signé avec une clé de développement locale et n’est pas une version de publication. L’installation directe de cet APK ne nécessite pas de compte Play Store.

## Périmètre retenu

Tous les modules disposent d’un écran natif. Leur première implémentation est volontairement simple ; elle ne constitue pas encore une copie fonctionnelle exhaustive de la version PC.

| Module | Première implémentation |
| --- | --- |
| Tableau de bord | Équipe active, effectif, prochaine rencontre et bilan |
| Joueurs | Création/modification, photo choisie sur l’appareil, poste et disponibilité actuelle |
| Clubs et équipes | Création/modification, sélection de l’équipe, séparation des saisons |
| Rencontres | Calendrier, création/modification, clubs, date, lieu, score et état |
| Faits de match | Chronomètre, mi-temps, joueurs sur la feuille de match, raccourcis, référentiel PC, corrections et annulations |
| Classement | Classement manuel PC par équipe/saison, points et différence automatiques, modification des bilans et ajout de clubs |
| Statistiques | Référentiel PC, participations, buts, passes, duels, cartons et indicateurs avancés ; baselines par équipe et date, temps de jeu du direct terminé |
| Équipe type | Onze indicatif selon le schéma, les postes et un barème simple de performances |
| Formation | Schéma, onze, banc, coach et capitaine ; protection des compositions historiques |
| Paramètres | Choix de saison, sauvegarde/export et import de sauvegarde PC ou Android |

Les cartes FUT et le Studio graphique sont exclus du périmètre choisi. La parité fonctionnelle exhaustive avec le PC n’est pas annoncée : restent notamment la saisie des bilans statistiques initiaux sur mobile, les séries de forme du classement en édition, les suppressions contrôlées, la copie d’effectif à la création d’une saison et certaines commandes avancées du direct (durée, recalage du chronomètre). Le onze type utilise un barème simple, distinct de celui du PC. Les données importées, y compris les statistiques initiales et les séries de forme, restent conservées.

## Données et blessures

### Copier les données du PC dans l’émulateur

Lancer `transferer-donnees-pc.bat` lorsque l’émulateur est ouvert. Le script prépare un instantané de toutes les collections PC et des photos/logos disponibles, l’envoie uniquement dans l’émulateur local et vérifie chaque fiche et image après import. Les données restent en dehors de l’APK et du dépôt Git, dans `Android/private/`.

La copie est un transfert ponctuel, sans synchronisation automatique. Les fiches PC mettent à jour les identifiants correspondants ; les fiches créées uniquement sur Android sont conservées. Une sauvegarde de la base Android est créée dans son stockage privé avant la fusion. L’équipe et la saison actives sont reprises du PC. Les originaux PC sont lus, jamais modifiés.

Le transfert utilise l’APK de débogage et son outil de test : compiler `assembleDebugAndroidTest` en plus de l’application avant la première utilisation. Le rapport local est enregistré dans `private/pc-import-report.json`. Les fichiers image absents du PC sont signalés dans `private/pc-import-manifest.json`.

- Les données de l’application sont enregistrées dans son stockage Android privé, avec écriture atomique. Aucune donnée personnelle n’est intégrée à l’APK.
- Importer une sauvegarde remplace les données de l’application Android après avertissement. Exporter sa sauvegarde avant un remplacement.
- Les formats reconnus sont `stadium-club-transfer`, `sr1-foot-mobile-preparation` et `sr1-foot-android-backup`, version 1. Les photos intégrées au paquet sont conservées. Les imports sont limités à 64 Mo dans cette V1.
- Les sauvegardes Android sont destinées à cette application. Le retour exhaustif Android → PC n’est pas encore un workflow validé : ne pas importer le fichier Android dans la version PC comme s’il s’agissait d’un transfert PC.
- Les fichiers PC d’origine ne sont jamais ouverts ni modifiés par l’application.
- Une blessure actuelle n’efface jamais les anciennes compositions. Une nouvelle sélection d’un joueur actuellement blessé est refusée ; sa présence déjà enregistrée est conservée.
- La désinstallation de l’application ou la réinitialisation de l’émulateur supprime les données locales. Utiliser l’export avant ces opérations.

## Outils gratuits et versions

Java 17 (Eclipse Temurin), Gradle 8.9, Android Gradle Plugin 8.7.2, SDK 35. L’application fonctionne à partir d’Android 8 (API 26). Les outils de compilation téléchargent leurs dépendances au premier lancement ; l’application elle-même fonctionne hors connexion et ne demande pas la permission Internet.

Les outils et l’émulateur sont gratuits. La publication sur un magasin peut avoir ses propres conditions ; elle ne fait pas partie de cette procédure de test local.

Documentation : [émulateur Android officiel](https://developer.android.com/studio/run/emulator), [compatibilité des outils de compilation](https://developer.android.com/build/releases/agp-8-7-0-release-notes).
