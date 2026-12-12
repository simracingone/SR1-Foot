# Historique des versions

## Modifications en cours

- Retrait des tâches de mise à jour et réorganisation des paramètres Windows.
- Calendrier et statistiques : résultats lisibles, écussons alignés et prise en charge des forfaits à domicile ou à l’extérieur.
- Clubs et équipes : vues grille et liste, cartes alignées et écussons agrandis.
- Équipe type, Studio graphique, cartes joueurs et classement : profils et données plus lisibles.

## 1.3.2 — 12 décembre 2026

- Calendrier : prochains matchs affichés en premier, puis résultats du plus récent au plus ancien.
- Rencontres OL : ajout du match OL–Marseille du 13 décembre 2026 à 20 h 45 au Groupama Stadium.
- Classement et calendrier : conservation des anciennes rencontres sans identifiant de saison.
- En-tête PC : logo de l’application et blason du club correctement séparés.
- Android/tablette : mise en page de formation, logo et sélecteur tactique harmonisés.
- Nettoyage des artefacts locaux et des fichiers de test avant publication.

## 1.3.1 — 10 décembre 2026

- Les sélecteurs Club, Équipe et Rencontre affichent les écussons et utilisent des fonds colorés. La rencontre affiche les deux clubs dans l’ordre domicile, visiteur.
- Le bouton **Laisser une tâche** ouvre un formulaire à côté du module en cours. Les tâches sont conservées localement et peuvent être modifiées, clôturées, rouvertes ou copiées depuis **Paramètres**.
- Le mode d’emploi est accessible dans **Paramètres**. Les guides Windows couvrent la barre de sélection, les tâches et la mise à jour par archive.
- Le module **Cartes joueurs** utilise des visuels SR1 Foot et conserve les évaluations existantes. Les exports PNG adoptent une présentation de fiche joueur.
- Le code et les créations originales de SR1 Foot sont publiés sous CC0 1.0.
- Cette publication fournit l’application Windows et son mode de saisie sur tablette Windows.

## 1.3.0 — 9 décembre 2026

- version Android native 0.4 fonctionnelle, avec interface tactile, effectif, compositions, calendrier, direct et statistiques ;
- contrôles de compilation, Lint et règles métier Android intégrés ;
- améliorations de l’interface PC/PWA pour les formations, faits de match, classements et tableaux de bord.

## 1.2.0 — 6 décembre 2026

- préparation mobile depuis **Paramètres** : export des clubs, équipes, joueurs, identifiants, photos et logos dans un fichier `.sr1mobile.json` ;
- nouvelle application mobile téléphone/tablette dédiée aux faits de match, avec saisie tactile, score, chronologie et export `.sr1match.json` ;
- projet natif iPhone préparé avec Capacitor dans `PWA/ios` ;
- configuration Codemagic ajoutée pour compiler la version iOS dans le cloud ;
- documentation mise à jour pour distinguer l’application PC de l’outil mobile de saisie.

## 1.1.1 — 4 décembre 2026

- Module Faits de match avec 65 actions et une chronologie par équipe, minute et catégorie.
- Prise en compte des faits des matchs de championnat joués et renseignés dans les statistiques individuelles et les cartes joueurs.
- Cartes joueurs avec calcul par poste, réglages du coach et export PNG.
- Profils compacts assortis au niveau du joueur et match à la une harmonisé avec le tableau de bord.
- Équipe type complétée avec les joueurs disponibles et sélection d’un joueur-coach dans la composition.
- Affiches de statistiques du club et des joueurs en portrait dans le Studio graphique.
- Sauvegardes locales en un clic, historique et rappel après sept jours.
- Barre de menus native d’Electron et bouton Fermer.
- Mises à jour manuelles depuis les releases GitHub.

## 1.1.0 — 2 décembre 2026

- séparation claire entre les clubs et leurs différentes équipes ;
- gestion des classements manuels par équipe et par saison ;
- amélioration des compositions avec coach, capitaine et nouveaux dispositifs ;
- modèles Studio graphique mis à jour ;
- nouveau centre d’activité et de notifications dans la barre supérieure ;
- amélioration de l’architecture, des exports et des noms de fichiers.

## 1.0.0

- première version de SR1 Foot.
